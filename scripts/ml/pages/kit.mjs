// What the browser tests of the machine learning pages have in common: opening a page,
// looking at it as a careful reader would, and pressing everything on it.
import { createRequire } from 'node:module'

const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM ?? import.meta.url)('playwright')
export const BASE = process.env.BASE_URL ?? 'http://localhost:4173', SHOTS = process.env.SHOTS
export const SIZES = { wide: [1366, 768], low: [1366, 650], large: [1920, 1080], small: [1024, 768], tablet: [744, 1133], phone: [390, 844], narrow: [320, 640], lying: [844, 390] }

let good = 0
export const wrong = []
export const say = (ok, text, more = '') => { if (ok) good++; else { wrong.push(text); console.log(`FAIL  ${text}${more ? `: ${more}` : ''}`) } return ok }
export const done = (what) => { console.log(`${what}: ${good} checks, ${wrong.length} wrong`); return wrong.length ? 1 : 0 }

export const browser = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' }))

// The fonts come from outside like for everybody, or every width would be measured in another font. Each file is fetched once for all pages.
const FONTS = /^fonts\.(googleapis|gstatic)\.com$/, kept = new Map()
const fetched = (url, agent) => fetch(url, { headers: { 'user-agent': agent } }).then(async (r) => { if (!r.ok) throw new Error(`${r.status}`); return { status: 200, headers: { 'content-type': r.headers.get('content-type'), 'access-control-allow-origin': '*' }, body: Buffer.from(await r.arrayBuffer()) } })
async function font(route) {
  const url = route.request().url(), agent = (await route.request().allHeaders())['user-agent']?.replace('Headless', '') // another browser gets other files
  for (let i = 0; i < 4; i++) {
    if (!kept.has(url)) kept.set(url, fetched(url, agent))
    try { return await route.fulfill(await kept.get(url)) } catch { kept.delete(url); await new Promise((r) => setTimeout(r, 500 * 2 ** i)) }
  }
  return route.abort().catch(() => {})
}

/** A page with everything that goes wrong on it written down. `api`: how the server answers, else it is not there. */
export async function open(path, { size = 'wide', theme = 'dark', calm = false, api, slow } = {}) {
  const [width, height] = SIZES[size], touch = width < 800 || height < 500
  const context = await browser.newContext({ viewport: { width, height }, colorScheme: theme, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1, reducedMotion: calm ? 'reduce' : 'no-preference', permissions: ['clipboard-read', 'clipboard-write'] })
  await context.addInitScript((t) => { try { localStorage.setItem('sid-theme', t) } catch { /* no storage */ } }, theme)
  const page = await context.newPage(), errors = []
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 200)))
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR|CORS/.test(m.text())) errors.push(m.text().slice(0, 200)) })
  await page.route((url) => !url.href.startsWith(BASE) && /^https?:/.test(url.href), (route) => (FONTS.test(new URL(route.request().url()).hostname) ? font(route) : api ? api(route) : route.abort()))
  if (slow) await (await context.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: slow }) // a processor so many times slower
  await page.goto(BASE + path, { waitUntil: 'load', timeout: 90000 })
  await page.waitForSelector('.ml h1', { timeout: 60000 })
  // by name: the fonts of the formulas are our own and always there
  const own = await page.evaluate(() => Promise.race([Promise.all(['400 16px "Work Sans"', '600 16px "Work Sans"', 'italic 32px "Instrument Serif"'].map((f) => document.fonts.load(f))).then((all) => all.every((l) => l.length && l.every((f) => f.status === 'loaded')), () => false), new Promise((r) => setTimeout(r, 20000, false))]))
  if (!own) say(false, `${path} ${size} ${theme}: the fonts of the site are there`, 'its widths are those of another font')
  return { page, errors, touch, size, close: () => context.close(), name: `${path} ${size} ${theme}${calm ? ' calm' : ''}` }
}

/** What a careful reader sees: nothing wider than the window, no cut words, no small targets, a name on everything. */
export async function look(on, when = '') {
  const found = await on.page.evaluate((touch) => {
    const root = document.querySelector('.ml'), out = [], seen = (e) => { if (!e.checkVisibility({ contentVisibilityAuto: true, opacityProperty: true, visibilityProperty: true })) return false; const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.opacity !== '0' && !e.closest('[aria-hidden="true"], [hidden], .katex-mathml, .ant-slider, [inert]') }
    const named = (e) => `${e.tagName.toLowerCase()}.${String(e.className?.baseVal ?? e.className).split(' ').slice(0, 2).join('.')} “${(e.innerText ?? e.getAttribute('aria-label') ?? '').trim().slice(0, 32).replaceAll('\n', ' ')}”`
    // the site clips what is too wide, so the edges of the elements are measured; what scrolls or is cut off on purpose by a box around it may be wider
    const held = (e) => { for (let p = e.parentElement; p && p !== root.parentElement; p = p.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(p).overflowX)) return true; return false }
    for (const e of root.querySelectorAll('*')) { const r = e.getBoundingClientRect(); if (r.width > 1 && r.height > 1 && (r.right > innerWidth + 1 || r.left < -1) && !e.closest('svg, .katex, .sr-only, [aria-hidden="true"]') && seen(e) && !held(e)) { out.push(`over the edge, ${Math.round(r.left)} to ${Math.round(r.right)} of ${innerWidth}: ${named(e)}`); break } }
    const ids = [...document.querySelectorAll('[id]')].map((e) => e.id), twice = ids.filter((id, i) => id && ids.indexOf(id) !== i)
    if (twice.length) out.push(`ids there twice: ${[...new Set(twice)].slice(0, 4)}`)
    for (const e of root.querySelectorAll('button, a[href], input, select, textarea, [role="tab"], [role="radio"], [role="switch"], summary')) {
      if (!seen(e)) continue
      const name = e.getAttribute('aria-label') || e.getAttribute('aria-labelledby') || e.innerText?.trim() || e.title || e.placeholder || e.labels?.length || e.closest('label')
      if (!name) out.push(`no name: ${named(e)}`)
      const r = e.getBoundingClientRect(), box = e.closest('label')?.getBoundingClientRect() ?? r
      if (touch && e.tagName !== 'INPUT' && getComputedStyle(e).display !== 'inline' && (Math.max(r.height, box.height) < 43.5 || Math.max(r.width, box.width) < (e.closest('.mls-rail') ? 32 : 43.5)) && !e.closest('p, .ml-prose')) out.push(`small to press, ${Math.round(r.width)}x${Math.round(r.height)}: ${named(e)}`)
    }
    for (const e of root.querySelectorAll('*')) {
      if (!e.childNodes.length || ![...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) || !seen(e)) continue
      const s = getComputedStyle(e)
      if (e.scrollWidth > e.clientWidth + 2 && e.clientWidth && /hidden|clip/.test(s.overflowX)) out.push(`cut: ${named(e)}`)
      if (s.webkitLineClamp !== 'none' && e.scrollHeight > e.clientHeight + 2) out.push(`cut after ${s.webkitLineClamp} lines: ${named(e)}`)
      if (/undefined|\bNaN\b|\[object |\$\{|\$[a-z]/.test(e.innerText ?? '') && !e.closest('pre, code, .katex, textarea')) out.push(`a hole in a text: ${named(e)}`)
    }
    return [...new Set(out)]
  }, on.touch)
  say(!found.length, `${on.name}${when && `, ${when}`}: nothing cut, small or nameless`, found.slice(0, 6).join(' | '))
  quiet(on, when)
}
/** Nothing went wrong in the page since the last time. */
export function quiet(on, when = '') { const e = on.errors.splice(0); return say(!e.length, `${on.name}${when && `, ${when}`}: no errors`, e.slice(0, 3).join(' | ')) }
export async function shot(on, name) { if (SHOTS) await on.page.screenshot({ path: `${SHOTS}/${name}-${on.size}.png` }) }

/** Presses every button inside `scope` once, also those that only come up on the way. → their names */
export async function pressAll(on, { scope = '.ml', skip = /^$/, most = 160, wait = 120, after } = {}) {
  const pressed = new Set()
  for (let n = 0; n < most; n++) {
    const next = await on.page.evaluate(({ scope, had }) => {
      const all = [...document.querySelectorAll(scope)].flatMap((root) => [...root.querySelectorAll('button, [role="tab"], [role="radio"], [role="switch"], [role="checkbox"], summary')])
      const times = new Map()
      for (const e of all) {
        const r = e.getBoundingClientRect(), s = getComputedStyle(e)
        if (!r.width || s.visibility === 'hidden' || e.disabled || e.getAttribute('aria-disabled') === 'true' || e.closest('[inert]') || (e.closest('a[href]') && new URL(e.closest('a[href]').href).pathname !== location.pathname)) continue
        const name = `${(e.closest('[aria-label], section, fieldset')?.getAttribute('aria-label') ?? '').slice(0, 30)} › ${(e.getAttribute('aria-label') ?? e.innerText ?? '').trim().replace(/\s+/g, ' ').replace(/\d+([.,]\d+)*/g, '#').slice(0, 50)}`
        const k = (times.get(name) ?? 0) + 1; times.set(name, k)
        const id = k > 1 ? `${name} (${k})` : name
        if (had.includes(id)) continue
        document.querySelector('[data-next]')?.removeAttribute('data-next'); e.setAttribute('data-next', '')
        return id
      }
      return null
    }, { scope, had: [...pressed] })
    if (!next) break
    pressed.add(next)
    if (skip.test(next)) continue
    try { await on.page.locator('[data-next]').click({ timeout: 4000 }) } catch (e) { if (!/detached|not attached|waiting for locator/.test(e.message)) say(false, `${on.name}: “${next}” can be pressed`, e.message.split('\n')[0].slice(0, 140)) }
    await on.page.waitForTimeout(wait)
    if (!quiet(on, `after “${next}”`)) break
    await after?.(next)
  }
  say(pressed.size < most, `${on.name}: all buttons were pressed`, `${pressed.size}, and there are more`)
  return [...pressed]
}
