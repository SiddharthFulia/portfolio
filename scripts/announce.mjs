// Tells search engines which pages are new, changed or gone: IndexNow, one message
// that Bing, Yandex, Seznam, Naver, Yep, Amazon and the Internet Archive share among
// themselves (indexnow.org/searchengines.json). Google does not take part, it reads the sitemap.
//
//   node scripts/announce.mjs                      what the live version changed. Only shows it
//   node scripts/announce.mjs --send               and sends it, but only if the variable ANNOUNCE is "on"
//   node scripts/announce.mjs --deployment a1b2c3d4  what this commit changed; waits until it is live
//   node scripts/announce.mjs --before old.json    everything that is different from an older list
//   node scripts/announce.mjs --list dist/pages.json   reads a file, not the live site
//
// What changed is in /pages.json, which the build writes (scripts/changes.mjs).
// .github/workflows/announce.yml runs this after every deployment. It needs nothing
// but Node: no packages, no secret. The key is meant to be public: the file of that
// name in public/ proves that the message comes from this site.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export const SITE = 'https://www.siddharthfulia.com'
export const KEY = '6d37828a93dadb8e8df6ac451dd7dbf4'
const TO = 'https://api.indexnow.org/indexnow'
const MOST = 10_000 // addresses in one message, by the rules of IndexNow

const SAYS = {
  200: 'Taken.', 202: 'Taken. The key is still being checked, which is normal the first time.',
  400: 'The message has the wrong form.', 403: `The key was not accepted. Does ${SITE}/${KEY}.txt show it?`,
  422: 'Some addresses are not on this site, or the key does not fit them.', 429: 'Too many messages. Wait, and send this once more by hand.',
}

/** The addresses that one commit changed or took away. */
export const changedBy = (list, commit) => [...Object.entries(list.pages).filter(([, [, , c]]) => c && c === commit).map(([path]) => path), ...Object.entries(list.gone ?? {}).filter(([, c]) => c === commit).map(([path]) => path)]
/** The addresses that differ between two lists. */
export const changedSince = (list, old) => [...Object.entries(list.pages).filter(([path, [print]]) => old.pages[path]?.[0] !== print).map(([path]) => path), ...Object.keys(old.pages).filter((path) => !list.pages[path])]
/** How the site writes an address; the sitemap has no other (check-heads.mjs). ".evil.example" behind the name of the site would be another site. */
export const ADDRESS = /^\/$|^(\/[a-z0-9-]+)+$/
/** The message, as IndexNow wants it. A list with anything else in it is broken: then there is none. */
export const message = (paths) => {
  const odd = paths.find((path) => !ADDRESS.test(path))
  if (odd !== undefined) throw new Error(`${JSON.stringify(odd)} is not an address of this site. The list is broken, so nothing is sent.`)
  return { host: new URL(SITE).host, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList: [...new Set(paths)].map((path) => SITE + path) }
}

const get = (path) => fetch(SITE + path, { signal: AbortSignal.timeout(15_000), headers: { 'User-Agent': 'announce.mjs (IndexNow)' } })

async function liveList(commit) {
  for (let tries = 10; ; tries--) {
    let why
    try {
      const answer = await get('/pages.json')
      if (answer.ok) { const list = await answer.json(); if (!commit || list.commit === commit || list.earlier.includes(commit)) return list; why = `the live version is ${list.commit}` }
      else why = `status ${answer.status}`
    } catch (e) { why = e.message }
    if (!commit || tries <= 1) throw new Error(`${SITE}/pages.json ${commit ? `does not know ${commit}` : 'can not be read'}: ${why}`)
    console.log(`Not live yet (${why}), once more in 30 seconds`)
    await new Promise((go) => setTimeout(go, 30_000))
  }
}

async function main(args) {
  const after = (name) => { const i = args.indexOf(name); return i < 0 ? undefined : args[i + 1] }
  const known = ['--send', '--deployment', '--before', '--list'], values = known.slice(1).map(after)
  for (const a of args) if (!known.includes(a) && !values.includes(a)) throw new Error(`${a}? Known are ${known.join(', ')}`)
  if (args.includes('--deployment') && !/^[0-9a-f]{8,40}$/.test(after('--deployment'))) throw new Error(`--deployment needs a commit, at least its first 8 signs, not ${JSON.stringify(after('--deployment'))}`)
  const file = (name) => JSON.parse(readFileSync(name, 'utf8'))
  const commit = after('--deployment')?.slice(0, 8)
  const list = after('--list') ? file(after('--list')) : await liveList(commit)
  if (!list?.pages?.['/']) throw new Error('This is not a list of pages, so nothing is sent.')
  const paths = after('--before') ? changedSince(list, file(after('--before'))) : changedBy(list, commit ?? list.commit)
  const { urlList, ...rest } = message(paths)
  console.log(`${Object.keys(list.pages).length} pages in version ${list.commit || 'without a commit'}, ${urlList.length} to announce`)
  for (const url of urlList.slice(0, 50)) console.log(`  ${url}${list.pages[new URL(url).pathname] ? '' : ' (gone)'}`)
  if (urlList.length > 50) console.log(`  and ${urlList.length - 50} more`)
  if (!urlList.length) return console.log('Nothing is new, so nothing is sent.')
  if (urlList.length > MOST) throw new Error(`One message holds ${MOST} addresses, these are ${urlList.length}`)
  if (!args.includes('--send') || process.env.ANNOUNCE !== 'on') return console.log('Only shown, not sent. Sending takes --send, and the variable ANNOUNCE has to be "on".')

  const proof = await get(`/${KEY}.txt`)
  if (!proof.ok || (await proof.text()).trim() !== KEY) throw new Error(`${SITE}/${KEY}.txt does not show the key (status ${proof.status}), so the message would be refused. Nothing was sent.`)
  const send = () => fetch(TO, { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify({ ...rest, urlList }), signal: AbortSignal.timeout(30_000) })
  let answer = await send()
  // IndexNow can refuse a key that it has not looked at yet, and take it a moment later.
  if (answer.status === 403) {
    console.log('403: the key was not accepted. Once more in 30 seconds, and only this once.')
    await new Promise((go) => setTimeout(go, 30_000))
    answer = await send()
  }
  const said = `${answer.status}: ${SAYS[answer.status] ?? 'Not an answer that IndexNow describes.'}`
  if (![200, 202].includes(answer.status)) throw new Error(said)
  console.log(`Sent ${urlList.length} addresses. ${said}`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main(process.argv.slice(2)).catch((e) => { console.error([e.message, e.cause?.code].filter(Boolean).join(': ')); process.exitCode = 1 })
