// Which addresses a search engine should know: every page and everything inside
// the collections, from the same lists the site itself uses. The build writes
// them to sitemap.xml (scripts/site-plugin.mjs), which names one file for each
// part of the site: Search Console then counts each part on its own.
//
// lastmod is when the text of a page last changed (scripts/changes.mjs). Search
// engines only believe it while it is always true, so a page whose time is not
// known has none.
import { existsSync, readFileSync } from 'node:fs'
import { COLLECTION_ITEMS } from '../src/data/collections.js'
import { SITE } from '../src/data/heads.js'
import { ROUTES, mediaSlug } from '../src/data/routes.js'

export { SITE }

const PUBLIC = new URL('../public/', import.meta.url)
const POSTERS = JSON.parse(readFileSync(new URL('media/manifest.json', PUBLIC), 'utf8'))
const PLACES = [...new Map([...ROUTES, ...COLLECTION_ITEMS].filter((r) => !r.path.includes('?')).map((r) => [r.path, r])).values()]

// An address with a query is a view of a page that is listed already.
export const sitemapPaths = () => ['/', ...PLACES.map((r) => r.path)]

/** The picture of a page under public/ and its size, null when it has none of its own. */
export function pictureOf(place) {
  const [file, width, height] = place.card ? [`/cards/${place.card}-800.webp`, 800, 450] : [POSTERS[mediaSlug(place)]?.poster?.dark, 1600, 1000]
  return file && existsSync(new URL(`.${file}`, PUBLIC)) ? { file, width, height } : null
}

const PARTS = { tools: 'tools', codex: 'games', algorithms: 'learn', ml: 'learn', science: 'science' }
const xml = (tag, spaces, rows) => `<?xml version="1.0" encoding="UTF-8"?>\n<${tag} xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${spaces}>\n${rows.join('\n')}\n</${tag}>\n`

/** File name → content: sitemap.xml and the parts it names. `changed`: address → when, or nothing. */
export function sitemapFiles(changed = () => null) {
  const parts = {}
  for (const place of [{ path: '/' }, ...PLACES]) {
    const picture = pictureOf(place)
    const image = picture ? `<image:image><image:loc>${SITE}${picture.file}</image:loc></image:image>` : ''
    ;(parts[PARTS[place.path.split('/')[1]] ?? 'pages'] ??= []).push(`  <url><loc>${SITE}${place.path}</loc>${changed(place.path) ? `<lastmod>${changed(place.path)}</lastmod>` : ''}${image}</url>`)
  }
  const files = Object.entries(parts).map(([part, rows]) => [`sitemap-${part}.xml`, xml('urlset', ' xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"', rows)])
  return Object.fromEntries([['sitemap.xml', xml('sitemapindex', '', files.map(([name]) => `  <sitemap><loc>${SITE}/${name}</loc></sitemap>`))], ...files])
}
