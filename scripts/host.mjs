// The built site as the host serves it: vercel.json, in the order the host reads
// it. The slash at the end goes, then redirects, headers, files, rewrites, and
// what is left gets 404.html. `vite preview` knows none of this.
//
//   node scripts/host.mjs dist 3188
//
// check-heads.mjs asks it for every address of the site.
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const TYPES = { html: 'text/html; charset=utf-8', js: 'application/javascript; charset=utf-8', mjs: 'application/javascript; charset=utf-8', css: 'text/css', json: 'application/json', xml: 'application/xml', txt: 'text/plain; charset=utf-8', md: 'text/markdown; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', avif: 'image/avif', webm: 'video/webm', mp4: 'video/mp4', wasm: 'application/wasm', woff2: 'font/woff2', pdf: 'application/pdf' }

/** "/codex/:slug", "/video/:path+" or a pattern with brackets → an expression and the names in it. */
function reader(source) {
  const names = []
  const pattern = source.replace(/:(\w+)(\((?:\\.|[^)])*\))?(\+?)/g, (_, name, own, many) => { names.push(name); return own ?? (many ? '([^/]+(?:/[^/]+)*)' : '([^/]+)') })
  const look = new RegExp(`^${pattern}$`)
  return (path) => { const m = path.match(look); return m && Object.fromEntries(names.map((name, i) => [name, m[i + 1]])) }
}
const rules = (list) => (list ?? []).map((rule) => ({ ...rule, read: reader(rule.source) }))

/** → (address) => { status, file, headers, location } for the build in `dist`. */
export function host(dist, config = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'))) {
  const [redirects, headers, rewrites] = [config.redirects, config.headers, config.rewrites].map(rules)
  const fileAt = (path) => [path, `${path}/index.html`].map((p) => join(dist, p)).find((f) => existsSync(f) && statSync(f).isFile())
  const fill = (to, parts) => to.replace(/:(\w+)\+?/g, (_, name) => parts[name])
  return (address) => {
    const [path, query = ''] = address.split('#')[0].split('?')
    if (config.trailingSlash === false && /.\/$/.test(path)) return { status: 308, location: path.replace(/\/$/, '') + (query && `?${query}`), headers: {} }
    const asked = new URLSearchParams(query)
    for (const rule of redirects) {
      const parts = rule.read(path)
      if (!parts || rule.missing?.some((m) => m.type === 'query' && asked.has(m.key))) continue
      const [whole, hash] = fill(rule.destination, parts).split('#')
      const [to, more = ''] = whole.split('?')
      const all = new URLSearchParams(more)
      for (const [k, v] of asked) if (!new URLSearchParams(more).has(k)) all.append(k, v)
      return { status: rule.permanent ? 308 : 307, location: to + (all.size ? `?${all}` : '') + (hash ? `#${hash}` : ''), headers: {} }
    }
    const sent = Object.assign({}, ...headers.filter((h) => h.read(path)).map((h) => Object.fromEntries(h.headers.map(({ key, value }) => [key, value]))))
    const own = fileAt(decodeURIComponent(path)) ?? rewrites.filter((r) => r.read(path)).map((r) => fileAt(r.destination)).find(Boolean)
    return { status: own ? 200 : 404, file: own ?? join(dist, '404.html'), headers: sent }
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [dist = 'dist', port = '3188'] = process.argv.slice(2)
  const answer = host(resolve(dist))
  createServer((req, res) => {
    const { status, file, headers, location } = answer(req.url)
    if (location) return res.writeHead(status, { Location: location }).end()
    const size = statSync(file).size
    const type = { 'Content-Type': TYPES[extname(file).slice(1)] ?? 'application/octet-stream' }
    const [, from, to] = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/) ?? []
    const end = Math.min(+(to || size - 1), size - 1)
    res.writeHead(from && status === 200 ? 206 : status, { ...type, 'Content-Length': from ? end - from + 1 : size, 'Accept-Ranges': 'bytes', ...(from && { 'Content-Range': `bytes ${from}-${end}/${size}` }), ...headers })
    return req.method === 'HEAD' ? res.end() : createReadStream(file, from ? { start: +from, end } : {}).pipe(res)
  }).listen(+port, () => console.log(`http://localhost:${port} serves ${dist} by the rules of vercel.json`))
}
