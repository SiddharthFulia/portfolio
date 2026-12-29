// Which addresses a search engine should know: every page and everything inside
// the collections, from the same lists the site itself uses. The build writes
// them to sitemap.xml (scripts/site-plugin.mjs).
import { COLLECTION_ITEMS } from '../src/data/collections.js'
import { ROUTES } from '../src/data/routes.js'

export const SITE = 'https://www.siddharthfulia.com'

// An address with a query is a view of a page that is listed already.
export const sitemapPaths = () => ['/', ...new Set([...ROUTES, ...COLLECTION_ITEMS].map((r) => r.path).filter((p) => !p.includes('?')))]

export const sitemapXml = () => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapPaths().map((p) => `  <url><loc>${SITE}${p}</loc></url>`).join('\n')}
</urlset>
`
