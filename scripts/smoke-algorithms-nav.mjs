// From lesson to lesson on /algorithms, by pressing links as a visitor does: after
// each one the address, the heading and the text of the new lesson are there, and the
// text can be seen. A page that stays empty fails, one that only takes its time does not.
// Then several links are pressed faster than the pages can fade into each other.
//
//   PREVIEW_PORT=4173 node scripts/smoke-algorithms-nav.mjs

import { chromium } from 'playwright'
import { TOPICS } from '../src/components/algorithms/topics.js'

const PORT = Number(process.env.PREVIEW_PORT || 4173)
const BASE = `http://localhost:${PORT}`
const WAIT = 10_000 // ms for a lesson to come: a busy computer takes its time

const IGNORED = [
  /Failed to load resource/i, /net::ERR_/i, /React Router Future Flag/i,
  /Download the React DevTools/i, /\[antd:/i, /ResizeObserver loop/i,
]
const ignorable = (msg) => !msg || IGNORED.some((re) => re.test(msg))

const browser = await chromium.launch({ channel: 'chrome', headless: true })
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const page = await ctx.newPage()
const errors = []
page.on('pageerror', (e) => {
  const msg = e?.message || String(e)
  if (!ignorable(msg)) errors.push({ kind: 'pageerror', msg })
})
page.on('console', (m) => {
  if (m.type() !== 'error') return
  const t = m.text()
  if (!ignorable(t)) errors.push({ kind: 'console.error', msg: t })
})

// What is on show. The opacity is that of the text with everything around it: a parent
// that stays at 0 hides it just as well.
const look = () => {
  const body = document.querySelector('.topic-body')
  let opacity = body ? 1 : 0
  for (let e = body; e; e = e.parentElement) opacity *= Number(getComputedStyle(e).opacity)
  return { url: location.pathname, h1: document.querySelector('h1')?.innerText.trim().replace(/\s+/g, ' ') ?? '', textLen: (body?.innerText ?? '').length, opacity }
}
const wrongIn = (is, { slug, title }) => [
  is.url !== `/algorithms/${slug}` && `the address is ${is.url}`, is.h1 !== title && `the heading is "${is.h1}"`,
  is.textLen < 200 && `${is.textLen} letters of text`, is.opacity < 0.95 && `opacity ${is.opacity}`,
].filter(Boolean)
// Looks until all of it is right, or the time is over.
async function arrived(lesson) {
  const began = Date.now()
  for (;;) {
    const is = await page.evaluate(look), wrong = wrongIn(is, lesson), ms = Date.now() - began
    if (!wrong.length || ms > WAIT) return { ...is, wrong, ms }
    await page.waitForTimeout(50)
  }
}
const press = (slug) => page.evaluate((s) => {
  const a = document.querySelector(`a[href="/algorithms/${s}"]`)
  a?.click()
  return !!a
}, slug)

console.log(`GO ${BASE}/algorithms/${TOPICS[0].slug}`)
await page.goto(`${BASE}/algorithms/${TOPICS[0].slug}`, { waitUntil: 'domcontentloaded', timeout: 20_000 })
let bad = 0
const say = (lesson, is) => {
  if (is.wrong.length) { bad++; console.log(`  FAIL  ${lesson.slug}: ${is.wrong.join(', ')}`) }
  else console.log(`  OK    ${lesson.slug}, "${is.h1}", ${is.textLen} letters after ${is.ms} ms`)
}
say(TOPICS[0], await arrived(TOPICS[0]))
for (const lesson of TOPICS.slice(1)) {
  // Pressed in the page: the list beside it is drawn anew with every lesson.
  if (!await press(lesson.slug)) { bad++; console.log(`  FAIL  ${lesson.slug}: no link to it`); await page.goto(`${BASE}/algorithms/${lesson.slug}`); continue }
  say(lesson, await arrived(lesson))
  await page.waitForTimeout(300) // the fade is over
}

// Each press comes while the page before still fades in. The last one counts.
console.log('\nPressed quickly')
for (const pause of [0, 40, 120]) {
  const way = []
  for (let i = 0; i < 6; i++) {
    const to = await page.evaluate(() => [...document.querySelectorAll('.tp-main a[data-mo-side]')].at(0)?.getAttribute('href'))
    if (!to || !await press(to.split('/').pop())) break
    way.push(to.split('/').pop())
    await page.waitForTimeout(pause)
  }
  const last = TOPICS.find((t) => t.slug === way.at(-1))
  if (way.length < 6) { bad++; console.log(`  FAIL  only ${way.length} links to press, ${pause} ms apart`); continue }
  const is = await arrived(last)
  await page.waitForTimeout(600)
  if (await page.evaluate(() => document.documentElement.classList.contains('vt-nav'))) is.wrong.push('the fade never ends')
  say(last, is)
}

await browser.close()
console.log(`\nRESULT: ${TOPICS.length} lessons, ${bad} wrong, ${errors.length} error(s)`)
for (const e of errors.slice(0, 20)) console.log(`  [${e.kind}] ${e.msg}`)
process.exit(bad || errors.length ? 1 : 0)
