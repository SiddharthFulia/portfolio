// /ml/<slug>: trains by itself, answers to every control, and everything below it works.
import { sets as SETS } from '../../../src/ml/data/index.js'
import { MODELS } from '../../../src/ml/list.js'
import { SIZES, look, open, quiet, say, shot } from './kit.mjs'

const wait = (page, ms) => page.waitForTimeout(ms)
const until = (page, f, arg, timeout = 15000) => page.waitForFunction(f, arg, { timeout }).then(() => true, () => false)
const step = (page) => page.$eval('.mls-count', (e) => Number(e.querySelector('b')?.textContent.replace(/\D/g, '') ?? -1))
const query = (page) => page.evaluate(() => location.search)
const key = (page, name) => page.locator('.mls-keys').first().getByRole('button', { name, exact: true })

/** The page with its first run over, or at least on its way. */
async function ready(path, more) {
  const on = await open(path, more), { page } = on
  on.there = await until(page, () => document.querySelector('.mlm-parts') && !document.querySelector('.mlm-turn') && document.querySelector('.mls-count b'), null, 60000)
  return on
}
const LONG = 240000 // the transformer may train for a minute, and takes two beside other tests
const trained = (page) => until(page, () => !document.querySelector('.mls-track[data-live]') && document.querySelector('.mls-count b'), null, LONG)

/** On a phone: the button beside the settings trains, says Stop while a run goes on, and ends it. Quick runs are over before it changes. */
async function stops(slug) {
  const on = await ready(`/ml/${slug}`, { size: 'phone' }), { page } = on, name = `/ml/${slug} phone`, go = page.locator('.mlm-short-go > :is([data-train], [data-stop])')
  if (!on.there) return on.close()
  await trained(page); await until(page, () => document.querySelector('.mlm-short-go > [data-train]'))
  say(await go.isVisible() && /^Train/.test(await go.innerText()), `${name}: the button says Train when nothing trains`, await go.innerText())
  await go.click(); await wait(page, 1300)
  const [live, word] = await page.evaluate(() => [!!document.querySelector('.mls-track[data-live]'), document.querySelector('.mlm-short-go > :is([data-train], [data-stop])').innerText.trim()])
  if (live && await page.locator('.mls-track[data-live]').count()) {
    say(word === 'Stop', `${name}: the button says Stop while a run trains`, word); await shot(on, `${slug}-stop`)
    await go.click(); say(await until(page, () => !document.querySelector('.mls-track[data-live]') && /^Train/.test(document.querySelector('.mlm-short-go > [data-train]')?.innerText ?? ''), null, 30000), `${name}: Stop ends the run, and the button says Train again`)
    say(!(await page.locator('.mlm-problem').count()) && await page.locator('.mls-count b').count(), `${name}: the stopped run stays on show`)
  }
  quiet(on, 'after Stop')
  await on.close()
}

/** What it costs: every formula ends inside the text, or can be swiped to its end, and no large bracket is cut above or below. */
async function costs(slug) {
  const on = await ready(`/ml/${slug}#cost`), { page } = on, name = `/ml/${slug}`
  if (!on.there || !(await page.locator('#cost').count())) return on.close()
  for (const [width, height] of [[1366, 768], [1024, 768], [744, 1133], [320, 640]]) {
    await page.setViewportSize({ width, height }); await wait(page, 500)
    const cut = await page.evaluate(() => {
      const box = document.querySelector('#cost .mlm-cost'); if (!box?.checkVisibility()) return ['the part is closed']
      const edge = box.getBoundingClientRect().right + 1.5
      return [...box.querySelectorAll('dd')].filter((d) => d.getBoundingClientRect().right > edge || d.scrollHeight > d.clientHeight + 1 || (getComputedStyle(d).overflowX !== 'auto' && [...d.querySelectorAll('.katex-html *')].some((e) => e.getBoundingClientRect().right > edge))).map((d) => d.previousElementSibling.textContent)
    })
    say(!cut.length, `${name} ${width}: the costs stand whole inside the page`, cut.join(', '))
  }
  quiet(on, 'after the costs')
  await on.close()
}

/** Nothing lies on top of its neighbour: the tiles of the data, the buttons beside each other. */
const clear = (page) => page.evaluate(() => {
  const out = []
  for (const row of document.querySelectorAll('.mlm-tiles, .mlm-short-go, .mlm-acts, .mlm-go, .mls-keys')) {
    const all = [...row.children].filter((e) => e.checkVisibility()).map((e) => e.getBoundingClientRect()), box = row.getBoundingClientRect()
    if (all.some((a, i) => a.right > box.right + 1.5 || all.some((b, j) => j > i && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1))) out.push(row.className)
  }
  return out
})

async function first(slug) {
  const on = await ready(`/ml/${slug}`, { size: 'low' }), { page } = on, name = `/ml/${slug}`
  if (!say(on.there, `${name}: a run comes by itself`)) { quiet(on); return on.close() }
  const seen = await page.evaluate(() => Object.fromEntries(['.mlm-stage', '.mlm-controls', '[data-train], [data-stop]', '.mls-main .mls-box', '.mls-play'].map((q) => { const r = document.querySelector(q)?.getBoundingClientRect(); return [q, !!r && r.width > 40 && r.top >= 0 && (q === '.mlm-stage' || q === '.mlm-controls' ? r.top < 260 : r.bottom <= innerHeight)] })))
  say(Object.values(seen).every(Boolean), `${name}: picture, controls and Train stand on the first screen`, Object.keys(seen).filter((q) => !seen[q]).join(' '))
  const under = await page.evaluate(() => { const top = document.querySelector('.mlm-foot')?.getBoundingClientRect().top + 18; return [...document.querySelectorAll('.mlm-controls .ml-param')].filter((e) => { const r = e.getBoundingClientRect(); return r.height && r.top < top && r.bottom > top + 2 }).length })
  say(under === 0, `${name}: no setting stands half under the button`)
  say(await query(page) === '', `${name}: its own start leaves the address bare`, await query(page))
  await trained(page)

  // the bar
  await key(page, 'Start over').click(); await wait(page, 200)
  if (await key(page, 'Pause').count()) await key(page, 'Pause').click()
  const a = await step(page); await wait(page, 700); say(await step(page) === a, `${name}: stands still when paused`)
  await page.locator('.mls-track .ant-slider-handle').first().focus(); const at = () => page.locator('.mls-track .ant-slider-handle').first().getAttribute('aria-valuenow').then(Number), b = await at()
  await key(page, 'One step forward').click(); await wait(page, 150); say(await at() === b + 1, `${name}: one step forward`)
  await key(page, 'One step back').click(); await wait(page, 150); say(await at() === b, `${name}: one step back`)
  await key(page, 'To the end').click(); await wait(page, 300); say(await key(page, 'One step forward').isDisabled(), `${name}: to the end`)
  await page.locator('.mls-track .ant-slider-handle').first().press('ArrowLeft'); await wait(page, 200); say(await key(page, 'One step forward').isEnabled(), `${name}: the slider moves the run`)
  const speed = page.locator('.mls-speed').first(), was = await speed.innerText(); await speed.click(); say(await speed.innerText() !== was, `${name}: another speed`)
  quiet(on, 'after the bar')
  await on.close()
}

async function settings(slug) {
  const on = await ready(`/ml/${slug}`), { page } = on, name = `/ml/${slug}`, train = page.locator('.mlm-controls [data-train]')
  if (!on.there) return on.close()
  const fine = async (what) => {
    if (await train.count() && /settings/.test(await train.innerText())) await train.click()
    await wait(page, 450); const ok = await until(page, () => document.querySelector('.mlm-problem') || (!document.querySelector('.mls-track[data-live]') && document.querySelector('.mls-count b')), null, LONG)
    say(ok && !(await page.locator('.mlm-problem').count()), `${name}: trains with ${what}`, await page.locator('.mlm-problem').innerText({ timeout: 300 }).catch(() => 'no end'))
    if (await page.locator('.mlm-problem').count()) { await page.getByRole('button', { name: 'Back to the start settings' }).click(); await wait(page, 500) }
    quiet(on, `with ${what}`)
  }
  const tiles = page.locator('.mlm-tile'), sets = await tiles.count()
  for (let i = 0; i < sets; i++) { await tiles.nth(i).click(); await fine(`the data ${await tiles.nth(i).getAttribute('aria-label')}`) }
  if (sets) await tiles.first().click()
  const list = page.locator('.mlm-controls .mlm-ways .ant-select'), rail = page.locator('.mlm-controls .mlm-ways .rail-option')
  for (let i = 0, n = await rail.count(); i < n; i++) { await rail.nth(i).click(); await fine(`the way ${await rail.nth(i).innerText()}`) }
  if (await list.count()) {
    const n = MODELS.find((m) => m.slug === slug).ways
    const took = new Set() // with the keys, each time one further than the way on the stage, and from the last to the first
    for (let i = 0; i < n; i++) { await list.click(); await wait(page, 250); await page.keyboard.press('ArrowDown'); await wait(page, 150); const what = (await page.locator('.mlm-way-list .ant-select-item-option-active').innerText()).split('\n')[0]; await page.keyboard.press('Enter'); took.add(what); await fine(`the way ${what}`) }
    say(took.size === n, `${name}: all ${n} ways are in the list`, [...took].join(', '))
  }
  await page.goto(page.url().split('?')[0]); await until(page, () => document.querySelector('.mls-count b'))
  const fold = page.locator('.mlm-controls .mlm-fold'); if (await fold.count()) await fold.click()
  for (let i = 0, n = await page.locator('.mlm-controls .ml-param').count(); i < n; i++) {
    const p = page.locator('.mlm-controls .ml-param').nth(i), slider = p.locator('.ant-slider-handle'), what = (await p.innerText()).split('\n')[0]
    if (await slider.count()) {
      const other = [], hear = async (when) => { const [said, seen] = [await slider.getAttribute('aria-valuetext') ?? await slider.getAttribute('aria-valuenow'), await p.locator('output').innerText()].map((t) => t.replace(/\s+/g, ' ').trim()); if (said !== seen) other.push(`${when}: says ${said}, shows ${seen}`) }
      await hear('at first'); for (const k of ['ArrowRight', 'ArrowLeft', 'End', 'ArrowLeft', 'Home', 'ArrowRight']) { await slider.press(k); await hear(k) }
      say(!other.length, `${name}: ${what} says aloud what it shows`, other.join('; '))
      for (const end of ['End', 'Home']) { await slider.press(end); await fine(`${what} at its ${end === 'End' ? 'most' : 'least'}`) }
      await page.goto(page.url().split('?')[0]); await until(page, () => document.querySelector('.mls-count b')); if (await fold.count()) await fold.click()
    } else if (await p.locator('.ant-switch').count()) { await p.locator('.ant-switch').click(); await fine(`${what} changed`); await p.locator('.ant-switch').click(); await fine(`${what} changed back`) }
  }
  await on.close()
}

/** Buttons of two runs that are narrower than their words with the air beside them, and keys below 44 px. */
const tight = (page) => page.evaluate(() => {
  const out = []
  for (const e of document.querySelectorAll('.mlm-versus button')) {
    if (!e.checkVisibility()) continue
    const r = e.getBoundingClientRect(), css = getComputedStyle(e), what = e.getAttribute('aria-label') || e.innerText.trim()
    if (e.closest('.mlm-bar') && (r.width < 43.5 || r.height < 43.5)) out.push(`${what} is ${Math.round(r.width)} x ${Math.round(r.height)}`)
    if (!e.matches('.ant-btn') || !e.innerText.trim()) continue
    const all = [...e.children].map((x) => x.getBoundingClientRect()).filter((q) => q.width), from = Math.min(...all.map((q) => q.left)), to = Math.max(...all.map((q) => q.right))
    if (from < r.left + parseFloat(css.paddingLeft) - 1 || to > r.right - parseFloat(css.paddingRight) + 1) out.push(`${what} needs ${Math.round(to - from + parseFloat(css.paddingLeft) + parseFloat(css.paddingRight))} and has ${Math.round(r.width)}`)
  }
  return out
})

async function compare(slug) {
  const on = await ready(`/ml/${slug}`), { page } = on, name = `/ml/${slug}`, go = page.getByRole('button', { name: /^Compare two/ })
  if (!on.there || !(await go.count())) return on.close()
  await go.click()
  say(await until(page, () => document.querySelectorAll('.mlm-half canvas, .mlm-half .mls-box').length > 1, null, 30000), `${name}: two runs stand beside each other`)
  say(await until(page, () => document.querySelector('.mlm-duel'), null, LONG), `${name}: and are compared in numbers`); await shot(on, `${slug}-two`)
  say(await until(page, () => /vs=/.test(location.search), null, 3000), `${name}: the second run stands in the address`)
  for (const [width, height] of [[390, 844], [1366, 768]]) { await page.setViewportSize({ width, height }); await wait(page, 500); const out = await tight(page); say(!out.length, `${name} ${width}: the buttons of two runs hold their words, every key has 44 px`, out.join(', ')) }
  await page.getByRole('button', { name: 'Back to one run' }).click(); say(await until(page, () => !/vs=/.test(location.search) && document.querySelector('.mlm-stage'), null, 4000), `${name}: and back to one run`)
  quiet(on, 'after the comparison'); await on.close()
}

/** Cards stand in rows that go from edge to edge, and the pictures of one row are equally high and begin on one line. */
const uneven = (page) => page.evaluate(() => {
  const out = []
  for (const box of document.querySelectorAll('.mlm-rows')) {
    const rows = new Map(), all = box.getBoundingClientRect()
    for (const e of box.children) { const k = Math.round(e.getBoundingClientRect().top); rows.set(k, [...(rows.get(k) ?? []), e]) }
    for (const row of rows.values()) {
      const at = (f) => new Set(row.map((e) => e.querySelector('.mlm-way-view')).filter(Boolean).map((e) => Math.round(f(e.getBoundingClientRect())))).size
      if (Math.abs(row[0].getBoundingClientRect().left - all.left) > 1.5 || Math.abs(row.at(-1).getBoundingClientRect().right - all.right) > 1.5 || at((q) => q.top) > 1 || at((q) => q.height) > 1) out.push(`${row.length} of ${box.children.length} in ${box.className}`)
    }
  }
  return out
})

/** The parts below come one after the other. A press in the list of contents and an address with a formula in it lead there before the last one has come. */
async function early(slug) {
  const at = (id) => { const r = document.getElementById(id)?.getBoundingClientRect(); return r && r.height > 30 && !document.querySelector('.mlm-turn') && r.top < innerHeight * 0.9 && r.bottom > 80 && (r.top < 180 || scrollY + innerHeight > document.documentElement.scrollHeight - 4) }
  const on = await open(`/ml/${slug}`, { slow: 4 }), { page } = on, name = `/ml/${slug}`, links = page.locator('.mlm-toc a')
  if (!await until(page, () => document.querySelector('.mlm-toc a'), null, 60000)) return on.close()
  const [heads, listed, left] = await page.evaluate(() => ['.mlm-part h2', '.mlm-toc a', '.mlm-turn'].map((q) => document.querySelectorAll(q).length)), id = (await links.last().getAttribute('href')).slice(1)
  say(left > 1 && heads === listed, `${name}: every heading is there at once, and the parts come after each other`, `${heads} headings, ${left} parts to come`)
  const was = await page.evaluate(() => new Promise((f) => { let gone = 0, most = 0; const id = setInterval(() => { const n = document.querySelectorAll('.mlm-in > :not(.mlm-turn)').length; if (n < most) gone++; most = Math.max(most, n) }, 10); setTimeout(() => { clearInterval(id); f(gone) }, 600) }))
  say(!was, `${name}: what has come stays`)
  await links.last().click(); say(await until(page, at, id, 20000), `${name}: a press in the list leads to ${id} while the parts still come`); quiet(on, 'after an early press')
  const formula = await page.locator('.mlm-math article').first().getAttribute('id').catch(() => null); await on.close()
  if (!formula) return
  const to = await open(`/ml/${slug}#${formula}`, { slow: 4 })
  say(await until(to.page, at, formula, 60000) && await to.page.evaluate((x) => document.activeElement?.id === x, formula), `${name}: an address with a formula in it leads to ${formula}`); quiet(to, 'after an address with a formula'); await to.close()
}

/** Back and a reload lead to the part where somebody was, also far down: it stands there from the first picture on, and stays. */
async function back(slug) {
  const on = await ready(`/ml/${slug}`), { page } = on, name = `/ml/${slug}`
  if (!on.there) return on.close()
  await trained(page)
  const was = await page.evaluate(() => { // the middle of the tallest part of the lower half, so that a few pixels make no difference
    const all = [...document.querySelectorAll('.mlm-part')], e = all.slice(all.length >> 1).sort((a, b) => b.offsetHeight - a.offsetHeight)[0], r = e.getBoundingClientRect()
    scrollTo({ top: scrollY + r.top + r.height / 2 - 200, behavior: 'instant' }); return e.id
  })
  await wait(page, 600)
  const record = () => {
    const seen = window.__seen = [], tick = () => { if (location.pathname.startsWith('/ml/') && scrollY > 200) { const e = [...document.querySelectorAll('.mlm-part')].find((x) => x.getBoundingClientRect().bottom > 200); if (e && seen.at(-1) !== e.id) seen.push(e.id) } requestAnimationFrame(tick) }
    tick()
  }
  const stays = async (how) => { await until(page, () => window.__seen?.length, null, 60000); await wait(page, 2500); const seen = await page.evaluate(() => window.__seen); say(seen.length === 1 && seen[0] === was, `${name}: ${how} leads to ${was} at once, and it stays there`, seen.join(', then ') || 'the page stays at its top') }
  await page.evaluate(() => document.querySelector('.mlm-trail a').click()); await until(page, () => location.pathname === '/ml' && document.querySelector('.ml h1')); await wait(page, 800)
  await page.evaluate(record); await page.goBack(); await stays('Back')
  await page.addInitScript(record); await page.reload({ waitUntil: 'load' }); await stays('a reload'); quiet(on, 'after the way back'); await on.close()

  // On a phone the page is short, and what stands below the parts is there before them: the same thing has to be at the same height again. A line of the stage more or less is fine.
  const low = await ready(`/ml/${slug}`, { size: 'phone' }), small = low.page
  if (!low.there) return low.close()
  await trained(small); await small.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight * 0.45, behavior: 'instant' })); await wait(small, 1200)
  const thing = await small.evaluate(() => { for (let y = 200; y < 740; y += 30) { const e = document.elementsFromPoint(innerWidth / 2 - 60, y).find((x) => !x.closest('.mls, nav[class*=fixed], header') && x.textContent.trim().length > 8 && x.textContent.length < 400); if (e) return [e.tagName, e.textContent.trim().slice(0, 40), e.getBoundingClientRect().top] } })
  const again = async (how) => {
    if (!thing) return
    await until(small, () => document.querySelector('.mlm-parts') && !document.querySelector('.mlm-turn'), null, 60000); await trained(small); await wait(small, 2500)
    const off = await small.evaluate(([tag, text, top]) => { const e = [...document.querySelectorAll(tag)].filter((x) => x.textContent.trim().startsWith(text)).at(-1); return e ? Math.round(e.getBoundingClientRect().top - top) : null }, thing)
    say(off !== null && Math.abs(off) <= 60, `${name} phone: ${how} leads to the same place`, off === null ? 'it is not there' : `${off} px off`)
  }
  await small.evaluate(() => document.querySelector('.mlm-trail a').click()); await until(small, () => location.pathname === '/ml' && document.querySelector('.ml h1')); await wait(small, 800)
  await small.goBack(); await again('Back'); await small.reload({ waitUntil: 'load' }); await again('a reload'); quiet(low, 'after the way back'); await low.close()
}

async function below(slug) {
  const on = await ready(`/ml/${slug}`), { page } = on, name = `/ml/${slug}`
  if (!on.there) return on.close()
  await trained(page)
  const parts = page.locator('.mlm-toc a')
  for (let i = 0, n = await parts.count(); i < n; i++) {
    const id = (await parts.nth(i).getAttribute('href')).slice(1); await parts.nth(i).click()
    say(await until(page, (x) => { const r = document.getElementById(x)?.getBoundingClientRect(); return r && r.top < innerHeight * 0.9 && r.bottom > 80 && (r.top < 180 || scrollY + innerHeight > document.documentElement.scrollHeight - 4) }, id, 6000), `${name}: the list leads to ${id}`)
  }
  // a box that opens on the way makes the page longer: the heading still ends where it should
  const ends = await page.evaluate(async () => {
    const wait = (ms) => new Promise((f) => setTimeout(f, ms)), to = document.querySelector('.mlm-toc a[href="#math"]'), above = document.getElementById('idea')
    if (!to || !above) return null
    scrollTo({ top: 0, behavior: 'instant' }); await wait(300); to.click(); await wait(150); above.style.paddingBottom = '300px'; await wait(2500)
    const top = document.getElementById('math').getBoundingClientRect().top; above.style.paddingBottom = ''
    return Math.round(top)
  })
  say(ends === null || (ends > 40 && ends < 180), `${name}: a part is reached although the page grows on the way`, `its heading stands at ${ends} px`)
  const shows = page.locator('.mlm-steps .mlm-show'), many = await shows.count()
  say(many > 0, `${name}: a phase can be seen in the run`)
  for (let i = 0; i < many; i++) {
    const title = await page.locator('.mlm-steps > li:has(.mlm-show) h3').nth(i).innerText(); await shows.nth(i).click()
    say(await until(page, (t) => scrollY < 400 && [...document.querySelectorAll('.mls-rail [data-on]')].some((e) => (e.getAttribute('aria-label') ?? e.innerText).trim() === t), title, 15000), `${name}: “See it” shows ${title}`)
  }
  for (const n of ['Next step', 'Show all', 'Start over']) { const b = page.locator('.mlm-derive').getByRole('button', { name: n }); if (await b.count()) { const was = await page.locator('.mlm-derive li').count(); await b.click(); await wait(page, 120); say(await page.locator('.mlm-derive li').count() !== was, `${name}: the derivation, ${n}`) } }
  for (let i = 0, tabs = page.locator('.mlm-code [role="tab"]'), n = await tabs.count(); i < n; i++) {
    await tabs.nth(i).click(); await page.locator('.mlm-code').getByRole('button', { name: /^Copy/ }).click(); await wait(page, 150)
    const copied = await page.evaluate(() => navigator.clipboard.readText()); say(/^(import|from|#|""")/m.test(copied) && copied.length > 80, `${name}: the code can be copied, ${await tabs.nth(i).innerText()}`)
  }
  const wide = await page.$$eval('.mlm-formula', (l) => l.filter((e) => e.scrollWidth > e.clientWidth + 2).length)
  if (wide) console.log(`      ${name}: ${wide} formulas wider than their box at 1366`)
  const links = await page.$$eval('.mlm-related a, .mlm-trail a, .mlm-next a', (l) => l.map((a) => a.getAttribute('href')))
  say(links.every((h) => h === '/ml' || /^\/ml\?family=\w+#models$/.test(h) || MODELS.some((m) => h === `/ml/${m.slug}`)), `${name}: its links lead to pages that exist`, links.join(' '))
  if (await page.locator('.mlm-field').count()) {
    await page.locator('.mlm-field').scrollIntoViewIfNeeded()
    say(await until(page, () => { const c = document.querySelector('.mlm-field canvas'); return document.querySelector('.mlm-field figcaption') && c?.width && new Set(new Uint32Array(c.getContext('2d').getImageData(0, 0, c.width, c.height).data.buffer)).size > 30 }, null, LONG), `${name}: the differential equation has its picture`)
  }
  if (MODELS.find((m) => m.slug === slug).ways > 1) {
    await page.locator('.mlm-way-plot').scrollIntoViewIfNeeded()
    const drawn = () => {
      const box = document.querySelector('.mlm-way-plot .mls-box'), can = [...(box?.querySelectorAll('canvas') ?? [])], lines = document.querySelectorAll('.mlm-way-plot .mls-legend li').length
      const inked = can.some((c) => c.width && c.height && new Set(new Uint32Array(c.getContext('2d').getImageData(0, 0, c.width, c.height).data.buffer)).size > 3)
      return lines > 1 && / over Round\. /.test(box.getAttribute('aria-label')) && inked
    }
    say(await until(page, drawn, null, LONG), `${name}: the ways have their curves, with an axis and at least two lines`, await page.evaluate(() => document.querySelector('.mlm-way-plot')?.innerText.slice(0, 120) || 'empty'))
    await until(page, () => [...document.querySelectorAll('.mlm-way-here')].every((e) => e.textContent.trim() && !e.hasAttribute('data-learns')), null, LONG)
    const [axis, under] = await page.evaluate(() => [/([^.:]+) over Round\. /.exec(document.querySelector('.mlm-way-plot .mls-box')?.getAttribute('aria-label') ?? '')?.[1].trim().toLowerCase(), [...document.querySelectorAll('.mlm-way-here')].map((e) => e.textContent.trim())])
    say(axis && under.every((t) => t && (!t.includes(', ') || t.split(', ')[1].toLowerCase().startsWith(axis))), `${name}: the number under a way is the one of its curve`, `${axis}: ${under.join(' | ')}`)
  }
  for (const [width, height] of [[1920, 1080], [1366, 768], [744, 1133], [390, 844], [320, 640]]) {
    await page.setViewportSize({ width, height }); await page.evaluate(() => document.querySelectorAll('details.mlm-part').forEach((d) => { d.open = true })); await wait(page, 250)
    const bad = await uneven(page); say(!bad.length, `${name}: every row of cards is full at ${width}`, bad.join('; '))
  }
  quiet(on, 'below the picture'); await on.close()

  const phone = await ready(`/ml/${slug}#code`, { size: 'phone' }); await wait(phone.page, 900)
  say(await phone.page.$eval('details#code', (d) => d.open) && !(await phone.page.$eval('details#math', (d) => d.open)), `${name}: on a phone a link opens its part and no other`)
  await phone.page.locator('details#math > summary').click(); say(await phone.page.$eval('details#math', (d) => d.open), `${name}: a part opens`)
  const set = phone.page.getByRole('button', { name: 'Settings', exact: true })
  if (await set.count()) { await set.click(); say(await until(phone.page, () => document.querySelector('.mlm-sheet')), `${name}: the settings come as a sheet`); await phone.page.keyboard.press('Escape'); await wait(phone.page, 400); say(!(await phone.page.locator('.mlm-sheet').count()), `${name}: and go with Escape`) }
  quiet(phone); await phone.close()
}

/** What can be done with a trained model, and a world that the visitor draws. */
async function live(slug) {
  const on = await ready(`/ml/${slug}`), { page } = on, name = `/ml/${slug}`
  if (!on.there) return on.close()
  const draw = page.getByRole('button', { name: 'Draw your own' }), tiles = page.locator('.mlm-controls .mlm-tile')
  for (let i = 0, n = await tiles.count(); i < n && /^(World)$/.test(await page.locator('.mlm-tiles').first().getAttribute('aria-label')) && !(await draw.count()); i++) { await tiles.nth(i).click(); await wait(page, 200) }
  if (await draw.count()) {
    await draw.click(); const grid = page.locator('.mlm-grid'), said = () => page.locator('.mlm-draw > .sr-only').innerText()
    for (const b of await page.locator('.mlm-brushes > button').all()) await b.click()
    await page.getByRole('radio', { name: 'Ice', exact: true }).click(); await grid.focus()
    for (const k of ['ArrowRight', 'ArrowRight', 'ArrowDown', 'Enter']) await page.keyboard.press(k)
    say(/Ice/.test(await said()), `${name}: a cell is painted with the keyboard`, await said())
    await page.getByRole('button', { name: 'Undo' }).click(); await page.getByRole('button', { name: 'Empty it' }).click()
    for (const size of ['Columns', 'Rows']) for (const end of ['Home', 'End', 'ArrowLeft']) await page.locator('.mlm-draw').getByRole('slider', { name: size }).press(end)
    await page.getByRole('button', { name: 'As it was at first' }).click(); await page.getByRole('radio', { name: 'Cliff', exact: true }).click()
    const r = await grid.boundingBox(); await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await page.mouse.down(); await page.mouse.move(r.x + r.width / 2 + 50, r.y + r.height / 2, { steps: 4 }); await page.mouse.up()
    const go = page.getByRole('button', { name: 'Train on it' })
    if (await go.isDisabled()) { say(await page.locator('.mlm-draw-wrong').innerText() !== '', `${name}: says why it can't train on a drawing`); await page.getByRole('button', { name: 'Undo' }).click() }
    await go.click(); say(await until(page, () => /world=\d/.test(location.search) && !document.querySelector('.mlm-draw') && document.querySelector('.mls-count b') && !document.querySelector('.mlm-stale span'), null, 30000), `${name}: trains on the drawn world, and the address knows it`)
    quiet(on, 'after the drawing'); await page.goto(page.url().split('?')[0]); await until(page, () => document.querySelector('.mlm-parts') && !document.querySelector('.mlm-turn') && document.querySelector('.mls-count b'), null, 60000)
  }
  if (!(await page.locator('#try').count())) return on.close()
  await trained(page); await page.evaluate(() => document.getElementById('try').scrollIntoView())
  say(await until(page, () => document.querySelector('.mlm-try > .mlm-box') && !document.querySelector('.mlm-try > [data-wait]'), null, LONG), `${name}: the trained model can be tried`); await wait(page, 900); await shot(on, `${slug}-try`)
  for (const ask of await page.locator('.mlm-ask').all()) {
    const title = await ask.getAttribute('aria-label'), answers = () => until(page, (t) => { const a = [...document.querySelectorAll('.mlm-ask')].find((e) => e.getAttribute('aria-label') === t)?.querySelector('.mlm-answer'); return a?.getAttribute('aria-busy') === 'false' && a.children.length && !a.querySelector('[role="alert"]') }, title, 30000)
    say(await answers(), `${name}: “${title}” answers by itself`, await ask.locator('.mlm-answer').innerText().catch(() => ''))
    for (const h of await ask.locator('.ant-slider-handle').all()) for (const end of ['Home', 'End']) await h.press(end)
    for (const t of await ask.locator('input[type="text"], input.ant-input').all()) { const was = await t.inputValue(); for (const x of ['', '???', was]) { await t.fill(x); await wait(page, 300) } }
    const go = ask.locator('button[type="submit"]'); if (await go.count()) await go.click()
    say(await answers(), `${name}: “${title}” answers with every field at its ends`, await ask.locator('.mlm-answer').innerText().catch(() => '')); quiet(on, `after “${title}”`)
  }
  if (await page.locator('.mlm-play').count()) {
    const box = page.locator('.mlm-play'), words = box.locator('.mlm-play-say'), a = await words.innerText(); await wait(page, 1600); say(await words.innerText() !== a, `${name}: the agent acts by itself`, a)
    for (const b of await box.locator('.mlm-hands button').all()) { await b.click(); await wait(page, 120) }
    if (await box.getByRole('button', { name: 'Play', exact: true }).count()) await box.getByRole('button', { name: 'Play', exact: true }).click()
    await box.getByRole('button', { name: 'Pause' }).click(); const c = await words.innerText(); await wait(page, 1300); say(await words.innerText() === c, `${name}: and rests when asked to`); quiet(on, 'after playing')
  }
  const picture = (q) => page.$eval(q, (c) => c.toDataURL())
  if (await page.locator('.mlm-make').count()) {
    const dot = page.getByRole('slider', { name: /Place in the small space/ }), made = () => page.locator('.mlm-made').evaluate((e) => e.querySelector('canvas')?.toDataURL() ?? e.innerText), a = await made()
    await dot.focus(); for (let i = 0; i < 8; i++) await page.keyboard.press('ArrowLeft'); await wait(page, 150); const b = await made(); say(b !== a, `${name}: another place makes something else`)
    const r = await page.locator('.mlm-map').boundingBox(); await page.mouse.move(r.x + 20, r.y + 20); await page.mouse.down(); await page.mouse.up(); await wait(page, 150); say(await made() !== b, `${name}: a press on the map moves the dot`)
    if (await page.getByRole('radio', { name: 'What it makes' }).count()) { const was = await picture('.mlm-map canvas'); await page.getByRole('radio', { name: 'What it makes' }).click(); await wait(page, 500); say(await picture('.mlm-map canvas') !== was, `${name}: the map of all it can make`) }
    quiet(on, 'after the small space')
  }
  if (await page.locator('.mlm-pad').count()) {
    const says = page.locator('.mlm-pad-says > p'), r = await page.locator('.mlm-pad-ink').boundingBox(), at = (x, y) => page.mouse.move(r.x + r.width * x, r.y + r.height * y, { steps: 6 })
    await until(page, () => /reads/.test(document.querySelector('.mlm-pad-says > p').innerText)); say(/reads 3/.test(await says.innerText()), `${name}: reads the three it starts with`, await says.innerText())
    await page.getByRole('button', { name: 'Wipe' }).click(); await wait(page, 200); say(!/reads/.test(await says.innerText()), `${name}: says nothing about an empty square`)
    await at(0.5, 0.15); await page.mouse.down(); await at(0.5, 0.85); await page.mouse.up(); await wait(page, 600); say(/reads/.test(await says.innerText()), `${name}: answers to a drawn line`, await says.innerText())
    await page.getByRole('button', { name: 'From the data' }).click(); await wait(page, 600); say(/reads/.test(await says.innerText()), `${name}: answers to a row of the data`); quiet(on, 'after the pad')
  }
  if (await page.locator('.mlm-message').count()) {
    const says = page.locator('.mlm-message .mlm-answer-text'), first = await says.innerText(), text = page.getByLabel('Your message')
    await page.getByRole('button', { name: 'A usual one' }).click(); await wait(page, 700); say(await says.innerText() !== first, `${name}: another message, another answer`, first)
    for (const x of ['', 'xyzzy', '   ', 'free free free']) { await text.fill(x); await wait(page, 400) } quiet(on, 'after the messages')
  }
  await on.close()
}

/** Sets of other people name their makers and licence wherever they are shown, each with its link, and say what is different here. */
async function credits() {
  const places = new Map(), jobs = []
  for (const { slug } of MODELS) for (const id of (await import(`../../../src/ml/models/${slug}/page.js`)).default.stage.sets ?? []) places.set(id, [...(places.get(id) ?? []), slug])
  for (const [id, slugs] of places) { const set = SETS.find((s) => s.id === id); if (set) jobs.push({ set, slug: slugs[0], size: jobs.length % 2 ? 'narrow' : 'low', theme: jobs.length % 4 < 2 ? 'light' : 'dark' }) }
  const see = async () => {
    for (let job; (job = jobs.shift());) {
      const { set, slug, size, theme } = job, on = await ready(`/ml/${slug}`, { size, theme }), { page } = on, name = `/ml/${slug}, ${set.title}, ${size} ${theme}`
      await page.locator('.mlm-tile').and(page.getByTitle(set.title, { exact: true })).first().click(); await wait(page, 300)
      const links = await page.$$eval('.mlm-sets .ml-credit a', (l) => l.map((a) => ({ to: a.getAttribute('href'), text: a.textContent, apart: a.target === '_blank' && /noopener/.test(a.rel) })))
      if (!set.source.url) say(!links.length, `${name}: a set made here names nobody else`)
      else {
        for (const [what, part] of [['makers', set.source], ['licence', set.licence]]) say(links.some((l) => l.to === part.url && l.text === part.name && l.apart), `${name}: names its ${what} with a link`, JSON.stringify(links))
        const more = page.locator('.mlm-sets .ml-credit-open')
        if (say(!(set.changes || set.notice) || await more.count() === 1, `${name}: has a button for what is different`) && await more.count()) {
          await more.click(); const text = await page.locator('.mlm-sets .ml-credit').innerText()
          for (const part of [set.changes, set.notice]) if (part) say(text.includes(part), `${name}: says ${part.slice(0, 40)}`)
          await look(on, 'with the changes open'); await more.click(); say(!(await page.locator('.mlm-sets .ml-credit').innerText()).includes(set.changes ?? set.notice), `${name}: folds them again`)
        }
      }
      quiet(on); await on.close()
    }
  }
  await Promise.all([see(), see(), see(), see()])
  const shown = SETS.filter((s) => s.source.url && places.has(s.id)).length; console.log(`      sources: ${shown} sets of other people on model pages, ${places.size} sets in all`)
}

const LOOK = process.env.LOOK // only look at the pages, in more sizes, and press nothing
const PARTS = { first, settings, compare, early, back, below, live, stops, costs }, only = (process.env.MODEL ?? '').split(',').filter(Boolean) // MODEL=costs,compare: only these parts of each page
export default async function model(names) {
  if (names[0] === 'sources') return credits()
  const all = names.length ? MODELS.filter((m) => names.includes(m.slug)) : MODELS, families = new Set()
  for (const { slug, family } of all) {
    const t = Date.now()
    const press = async (parts) => { if (parts.includes('early')) await early(slug); await Promise.all(parts.filter((k) => k !== 'early').map((k) => PARTS[k](slug))) } // the slowed page has the machine for itself
    if (only.length) { await press(only); console.log(`      ${slug}: ${Math.round((Date.now() - t) / 1000)} s`); continue }
    if (!LOOK) await press(Object.keys(PARTS))
    const whole = !families.has(family); families.add(family)
    const sizes = whole ? Object.keys(SIZES).flatMap((size) => ['dark', 'light'].map((theme) => [size, theme])) : [['wide', 'dark'], ['phone', 'light'], ...(LOOK ? [['narrow', 'dark'], ['low', 'light'], ['large', 'dark'], ['tablet', 'light'], ['small', 'dark'], ['lying', 'light']] : [])]
    const see = async () => { while (sizes.length) {
      const [size, theme] = sizes.shift(), on = await ready(`/ml/${slug}`, { size, theme }); await wait(on.page, 700); await shot(on, `${slug}-${theme}`)
      const over = await clear(on.page); say(!over.length, `${on.name}: nothing lies on top of something else`, over.join(', '))
      if (size !== 'lying') say(await on.page.evaluate(() => { const r = [...document.querySelectorAll('[data-train], [data-stop]')].find((e) => e.checkVisibility())?.getBoundingClientRect(); return r && r.top > 0 && r.bottom <= innerHeight }), `${on.name}: Train stands on the first screen`)
      await look(on); await on.close()
    } }
    await Promise.all([see(), see(), see(), see()])
    const calm = await ready(`/ml/${slug}`, { calm: true }); await trained(calm.page); await wait(calm.page, 400)
    say(await key(calm.page, 'One step forward').isDisabled(), `/ml/${slug}: with less movement the finished picture stands there`); await calm.close()
    console.log(`      ${slug}: ${Math.round((Date.now() - t) / 1000)} s`)
  }
  if (only.length) return
  await credits()
  const none = await open('/ml/k-meens'); say(await none.page.getByText('K-means', { exact: true }).first().isVisible(), '/ml/k-meens: names the model that comes nearest'); await look(none); await none.close()
}
