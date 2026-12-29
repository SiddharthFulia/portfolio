// Which pictures are in the photo spiral on the home page, in atlas order, and how
// many things that is. photo-spiral.mjs draws them; check-workbench.mjs says when
// something new is not in there yet.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { PLAYABLE_GAMES } from '../src/components/arcade/gameRegistry.js'
import { LAB_DEMOS } from '../src/data/labDemos.js'
import { EXPLORE_MODULES, SCIENCE_MODULES } from '../src/data/modules.js'
import { ROUTES } from '../src/data/routes.js'

const PUBLIC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'public')
// Not things built here, so they don't count towards the headline.
const PLAIN_PAGES = ['/about', '/projects', '/contact']
// A poster here is not one of our pages, or shows one that is gone.
const LEFT_OUT = ['passionfruit']

const slugify = (p) => p.replace(/^\//, '').replace(/[?=&/]+/g, '-').replace(/-+$/, '')

/** The number in the headline. */
export const thingsIn = (pictures) => pictures.filter((p) => !PLAIN_PAGES.includes(p.to)).length

/** [{ title, to, src: { dark, light }, kind: page | game | card }] */
export function collect() {
  const manifest = JSON.parse(readFileSync(path.join(PUBLIC, 'media', 'manifest.json'), 'utf8'))
  const poster = (slug) => {
    const p = !LEFT_OUT.includes(slug) && manifest[slug]?.poster
    if (!p?.dark || !existsSync(path.join(PUBLIC, p.dark))) return null
    return { dark: p.dark, light: p.light && existsSync(path.join(PUBLIC, p.light)) ? p.light : p.dark }
  }
  const card = (group, id) => {
    const file = `/cards/${group}/${id}-800.webp`
    return existsSync(path.join(PUBLIC, file)) ? { dark: file, light: file } : null
  }

  const pages = []
  const used = new Set()
  for (const r of ROUTES) {
    if (r.unlisted && !r.shelf) continue // part of another tool, like the library of Realism
    const slug = r.media || slugify(r.path), src = poster(slug)
    if (!src || used.has(slug)) continue
    used.add(slug)
    pages.push({ title: r.title, to: r.path, src, kind: 'page' })
  }
  const games = PLAYABLE_GAMES.map(({ slug, title }) => ({ title, to: `/codex/${slug}`, src: poster(`codex-${slug}`), kind: 'game' }))
  const lab = LAB_DEMOS.map(({ id, title }) => ({ title, to: `/lab?exp=${id}`, src: card('lab', id), kind: 'card' }))
  const modules = [['science', SCIENCE_MODULES], ['explore', EXPLORE_MODULES]].flatMap(([group, list]) =>
    list.map(({ id, label: title }) => ({ title, to: `/${group}/${id}`, src: card(group, id) || poster(`${group}-${id}`), kind: 'card' })))
  const repoDir = path.join(PUBLIC, 'cards', 'repos')
  const repos = (existsSync(repoDir) ? readdirSync(repoDir) : []).filter((f) => f.endsWith('-800.webp')).map((f) => {
    const id = f.slice(0, -'-800.webp'.length)
    return { title: id, to: '/projects', src: card('repos', id), kind: 'card' }
  })

  // Mix the groups evenly, so that no part of the wall is all games.
  const groups = [pages, games, lab, modules, repos].map((g) => g.filter((p) => p.src))
  return groups.flatMap((g, k) => g.map((p, i) => ({ ...p, at: (i + 0.5) / g.length + k * 1e-4 })))
    .sort((a, b) => a.at - b.at)
}
