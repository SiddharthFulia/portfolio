// Picking stays in place. On every page with a row of kinds a press shows only
// that kind, right below the row, and the row doesn't move by a single pixel.
// Used by smoke-effects.mjs ("kinds"): a few windows by default, all of them with
//
//   KINDS=all node scripts/smoke-effects.mjs kinds
//   KINDS=all KINDS_PAGES=/codex,/osint node scripts/smoke-effects.mjs kinds
//   KINDS_THEME=light node scripts/smoke-effects.mjs kinds
//
// path     the page; the row is found by its label
// deep     where the page has the row, if that is further down
// cards    what a kind holds, one element each. As many as the row says there are.
// address  what the address holds in front of the name of a kind; without it the first one is on show
// room     in which windows there is a row; in the others a list to choose from (select)
// stuck    the row goes along under the header; pressed there, the new list starts right below it
// search   the field that looks through all kinds, and a word that several of them have
export const PAGES = [
  { path: '/codex', label: 'Kinds of games', cards: '#codex-games [data-stay]:not([data-stay="play-table"])', address: '#', stuck: true, search: ['Search games', 'ch'], old: ['/codex#codex-physics', 'Physics'] },
  { path: '/tools', label: 'Kinds of tools', cards: '.tl-shelf .tl-card', address: '#', stuck: true, own: 'All' },
  { path: '/algorithms?view=problems', label: 'Level', address: '&level=' },
  { path: '/algorithms?view=lessons', label: 'Filter lessons', cards: '#lessons [data-stay]', address: '&kind=', stuck: true },
  { path: '/science', label: 'Kinds of feeds', cards: '#feeds [data-stay]', address: '#', stuck: true },
  { path: '/projects', label: 'Show projects', cards: '.kind-panel [data-fly="tile"]', address: '?type=', stuck: true },
  { path: '/osint', label: 'Kind of lookup', cards: '.osint-board .osint-key:not([data-key="more"])', address: '#', stuck: true, search: ['What do you want to look up?', 'example.com'] },
  { path: '/osint?view=directory', label: 'Price', address: '&price=' },
  { path: '/osint?view=directory', label: 'Subject', address: '&shelf=', room: (w, h) => w >= 640 && h > 800, select: '.osint-subject select' },
  { path: '/lab', label: 'Category', cards: '.kind-panel [data-card]', address: '?cat=', stuck: true, search: ['Search demos', 'wave'] },
  { path: '/', label: 'Categories', address: '?cat=', stuck: true, deep: '#workbench' },
  { path: '/explore', label: 'Layout', address: null },
]
export const SIZES = [[1440, 900], [1366, 650], [1024, 768], [768, 1024], [844, 390], [390, 844], [360, 640]]

// In the page: the row that is on show, and a film of it while something is pressed.
function tools() {
  const box = (el) => { const b = el.getBoundingClientRect(); return { top: b.top, bottom: b.bottom, left: b.left, right: b.right } }
  window.row = (label) => [...document.querySelectorAll('.rail')].filter((r) => r.getAttribute('aria-label') === label && r.getClientRects().length && getComputedStyle(r).visibility !== 'hidden' && r.getBoundingClientRect().height > 20)
    .sort((a, b) => Math.abs(a.getBoundingClientRect().top - innerHeight / 3) - Math.abs(b.getBoundingClientRect().top - innerHeight / 3))[0]
  // Which card stands in the middle of the window, and where; without cards how far down the page is. What is
  // above may be some pixels lower after a reload, as long as it was never on the screen: the card counts.
  window.stands = (cards, nth) => {
    const all = cards ? [...document.querySelectorAll(cards)].filter((c) => c.getClientRects().length) : []
    const top = (el) => { let y = -scrollY; for (let e = el; e; e = e.offsetParent) y += e.offsetTop; return Math.round(y) }
    const at = nth ?? all.findIndex((c) => top(c) + c.offsetHeight > innerHeight / 2)
    return all[at] ? [at, top(all[at])] : [-1, Math.round(-scrollY)]
  }
  window.film = (label) => {
    const start = window.row(label).getBoundingClientRect().top, foot = () => document.querySelector('footer')?.getBoundingClientRect().top < innerHeight
    const f = window.filmed = { start, moved: 0, wide: 0, foot: false, had: foot(), stop: false }
    const look = () => {
      const r = window.row(label); if (r) f.moved = Math.max(f.moved, Math.abs(r.getBoundingClientRect().top - start))
      f.wide = Math.max(f.wide, document.documentElement.scrollWidth - document.documentElement.clientWidth); // innerWidth grows on a phone with what sticks out
      f.foot ||= !f.had && foot()
      if (!f.stop) requestAnimationFrame(look)
    }
    look()
  }
  window.seenNow = (label, cards) => {
    const r = window.row(label), on = r.querySelector('[aria-checked="true"], [aria-selected="true"]'), said = on.getAttribute('aria-label') || on.textContent
    const all = cards ? [...document.querySelectorAll(cards)].filter((c) => c.getClientRects().length) : []
    const first = Math.min(...all.map((c) => c.getBoundingClientRect().top))
    return { on: said.replace(/,.*/, ''), says: +(/, (?:\d+ of )?(\d+)/.exec(said)?.[1] ?? NaN), cards: all.length, gap: all.length ? Math.round(first - r.getBoundingClientRect().bottom) : 0,
      split: [...document.querySelectorAll('.cat-head-title')].filter((h) => h.getClientRects().length && (h.offsetHeight > 1.6 * parseFloat(getComputedStyle(h).lineHeight) || h.scrollWidth > h.clientWidth + 1)).map((h) => h.textContent)[0],
      focus: !!document.activeElement.closest('.rail') && document.activeElement.closest('.rail').getAttribute('aria-label') === label, row: box(r), y: Math.round(scrollY), address: location.search + location.hash }
  }
}

export default async function kinds(ok, { launch, BASE, ORIGIN }) {
  const full = process.env.KINDS === 'all', only = process.env.KINDS_PAGES?.split(',')
  const sizes = full ? SIZES : [SIZES[0], SIZES[4], SIZES[6]], themes = process.env.KINDS_THEME ? [process.env.KINDS_THEME] : full ? ['dark', 'light'] : ['dark']
  const faults = Object.fromEntries(['moved', 'shown', 'below', 'first', 'whole', 'far', 'focus', 'wide', 'address', 'back', 'search', 'foot', 'heads', 'errors', 'unseen'].map((k) => [k, []]))
  const did = { presses: 0, far: 0, returns: 0, most: 0 }
  const jobs = PAGES.filter((p) => !only || only.includes(p.path)).flatMap((page) => sizes.flatMap((size) => themes.map((theme) => ({ page, size, theme }))))
  const host = await launch()

  async function one({ page: { path, label, cards, address, stuck, room, select, search, own, old, deep }, size: [w, h], theme }) {
    const at = `${path}${PAGES.filter((x) => x.path === path).length > 1 ? ` ${label}` : ''} ${w}x${h} ${theme}`, touch = w < 1000
    const ctx = await host.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, colorScheme: theme })
    await ctx.route((url) => url.origin !== ORIGIN, (route) => route.abort())
    await ctx.addInitScript((t) => localStorage.setItem('sid-theme', t), theme)
    await ctx.addInitScript(tools)
    const p = await ctx.newPage(); const errors = []
    p.on('pageerror', (e) => { if (!/Failed to fetch|^Event$|Failed to load|dynamically imported/.test(e.message)) errors.push(e.message) })
    const wait = (ms) => p.waitForTimeout(ms)
    const row = () => p.evaluateHandle((l) => window.row(l), label)
    const option = async (i) => (await (await row()).$$('.rail-option'))[i]
    const now = () => p.evaluate(([l, c]) => window.seenNow(l, c), [label, cards])
    const come = (test, arg) => p.waitForFunction(test, arg, { timeout: 9000 }).then(() => true, () => false)
    // Row and first card have arrived. On a busy computer hardly a picture is drawn in the time that is waited;
    // the film of the row runs on meanwhile, so whatever moves is still seen. Cards that leave fade out as copies
    // (Arrive.jsx): they get the time to go, and one that stays is counted with the others.
    const rest = () => come(([l, c]) => { const r = window.row(l), card = c && [...document.querySelectorAll(c)].find((x) => x.getClientRects().length); return !(c && document.querySelector(`[data-mo-ghost] :is(${c.split(' ').pop()})`)) && ![r?.closest('.rail-dock')?.firstElementChild, card].some((el) => el?.getAnimations().some((a) => a.playState === 'running')) }, [label, cards])
    const open = async (url) => { await p.goto(BASE + url); await p.locator('h1').first().waitFor({ timeout: 25_000 }); await come((l) => !!window.row(l), label); await wait(1400) }
    // a row further down the page: a quarter of the window from the top
    const bring = async () => { if (deep) { await p.evaluate((l) => scrollBy({ top: window.row(l).getBoundingClientRect().top - innerHeight / 4, behavior: 'instant' }), label); await wait(700) } }
    try {
      if (room && !room(w, h)) { // the list: the page stays where it is, and the address follows
        await p.goto(BASE + path); const list = p.locator(select); await list.waitFor({ timeout: 25_000 }); await wait(1400)
        const top = () => list.evaluate((l) => l.getBoundingClientRect().top), was = await top(), third = await list.locator('option').nth(2).getAttribute('value')
        await list.selectOption(third); await wait(900); did.presses++
        if (Math.abs(await top() - was) > 0.5) faults.moved.push(`${at}, the list moved ${(await top() - was).toFixed(1)} px`)
        if (new URL(p.url()).searchParams.get(address.slice(1, -1)) !== third) faults.address.push(`${at}: ${p.url()}`)
        await p.reload(); await list.waitFor({ timeout: 25_000 }); did.returns++
        if (await list.inputValue() !== third) faults.back.push(`${at}: reload, the list says ${await list.inputValue()}`)
        await ctx.close(); return
      }
      await open(path + (deep ?? ''))
      const names = await p.evaluate((l) => [...window.row(l).querySelectorAll('.rail-option')].map((o) => (o.getAttribute('aria-label') || o.title || o.textContent).replace(/,.*/, '').trim()), label)
      const keys = names.length
      const start = await now()
      if (!deep && (start.row.bottom > h || start.y)) faults.first.push(`${at}, ${Math.round(start.row.bottom)} px`)
      const cut = await p.evaluate((l) => { const r = window.row(l), s = r.querySelector('.rail-strip, .rail-grid'); return { swipe: s.scrollWidth - s.clientWidth, edge: r.hasAttribute('data-more-right') || r.hasAttribute('data-more-left'), low: Math.min(...[...r.querySelectorAll('.rail-option')].map((o) => o.getBoundingClientRect().height)) } }, label)
      if (cut.swipe > 1 && !(w < 640 && cut.edge)) faults.whole.push(`${at}, ${cut.swipe} px out of sight`)
      if (cut.low < 43.5) faults.whole.push(`${at}, ${cut.low} px high`)

      // One press, by mouse, finger or key: what moved, what is there, what does the address say?
      const pressed = async (i, how, act, far) => {
        await p.evaluate((l) => window.film(l), label)
        await act()
        const name = names[i], said = await come(([l, n]) => { const o = window.row(l)?.querySelector('[aria-checked="true"], [aria-selected="true"]'); return !!o && (o.getAttribute('aria-label') || o.title || o.textContent).replace(/,.*/, '').trim() === n }, [label, name])
        await wait(far ? 700 : 420); await rest()
        const f = await p.evaluate(() => { window.filmed.stop = true; return window.filmed }), s = await now(), what = `${at}, ${name} by ${how}${far ? ' from far down' : ''}`
        did.presses++; did.most = Math.max(did.most, f.moved)
        if (!said) faults.shown.push(`${what}: not chosen`)
        if (f.moved > 0.5) (far ? faults.far : faults.moved).push(`${what}, ${f.moved.toFixed(1)} px`)
        if (f.wide > 0) faults.wide.push(`${what}, ${f.wide} px`)
        if (f.foot) faults.foot.push(what)
        if (cards && !(own === name) && (s.cards !== s.says || !s.cards)) faults.shown.push(`${what}: ${s.cards} cards, the row says ${s.says}`)
        if (cards && !(own === name) && i && (s.gap < 0 || s.gap > 240)) (far ? faults.far : faults.below).push(`${what}: first card ${s.gap} px below`)
        if (!s.focus) faults.focus.push(what)
        if (s.split) faults.heads.push(`${what}: ${s.split}`)
        if (address) {
          if (new RegExp(`${address.replace('?', '\\?')}[^#&]`).test(s.address) !== i > 0) faults.address.push(`${what}: ${s.address || 'plain'}`)
        }
        return s
      }
      // A plain press on the spot: Playwright's own click would scroll the page first when it likes.
      const by = (i) => async () => { const b = await (await option(i)).boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2; if (touch) await p.touchscreen.tap(x, y); else await p.mouse.click(x, y) }
      const most = full ? keys : Math.min(keys, 5), list = Array.from({ length: most }, (_, i) => (i < most - 1 ? i : keys - 1)).slice(1)
      const way = touch ? 'finger' : 'mouse'
      await bring()
      for (const i of [...list, 0]) await pressed(i, way, by(i))

      // Keys: the arrow chooses the next one, Enter keeps it
      await (await option(0)).focus()
      for (let i = 1; i < Math.min(keys, full ? 5 : 3); i++) await pressed(i, 'arrow', () => p.keyboard.press('ArrowRight'))
      await p.keyboard.press('Enter')
      await pressed(0, 'Home', () => p.keyboard.press('Home'))
      if (touch) await p.evaluate(() => document.activeElement.blur()) // a finger goes on, not the keyboard

      // From far down: the row is stuck, the next list starts right under it. With the header away and there
      if (stuck) {
        for (const [turn, i] of [...new Set([keys - 1, 1, Math.floor(keys / 2)])].slice(0, full ? 3 : 2).entries()) {
          // Sections that were never on the screen only have an estimated height: again, until it holds.
          // The box is looked up while the row is there: on a phone /tools has only a button that far down.
          let deepest = 0
          const area = await p.evaluateHandle((l) => { const r = window.row(l); return r.closest('.tl-kinds') ?? r.closest('.rail-dock, aside').parentElement }, label)
          for (let n = 0; n < 4; n++) { deepest = await p.evaluate((box) => { scrollTo({ top: scrollY + box.getBoundingClientRect().bottom - innerHeight * 0.9, behavior: 'instant' }); return scrollY }, area); await wait(400) }
          await wait(400)
          if (deepest < h * 0.8) continue
          if (turn % 2) { await p.evaluate(() => scrollBy({ top: -80, behavior: 'instant' })); await wait(800); await rest() } // a little up: the header is back, the row below it
          // The tile that has the keyboard stays visible above the window: only a row inside the window counts
          const slim = await p.evaluate((l) => window.row(l)?.getBoundingClientRect().bottom > 0, label)
          did.far++
          if (!slim) { // a phone has one button there, which opens all kinds
            const button = p.locator('.shelf-now'), what = `${at}, ${names[i]} from the button`
            if (!await button.isVisible().catch(() => false)) { faults.far.push(`${at}: no row and no button there`); break }
            const top = () => button.evaluate((b) => b.getBoundingClientRect().top), before = await top()
            await button.tap(); await p.locator('.shelf-sheet .rail-option').nth(i).waitFor(); await wait(450)
            const b = await p.locator('.shelf-sheet .rail-option').nth(i).boundingBox(); await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await wait(1100)
            const after = await top(), s = await p.evaluate((c) => { const all = [...document.querySelectorAll(c)].filter((x) => x.getClientRects().length); return { y: scrollY, cards: all.length, gap: Math.min(...all.map((x) => x.getBoundingClientRect().top)) - document.querySelector('.shelf-now').getBoundingClientRect().bottom, sheet: !!document.querySelector('.shelf-sheet'), name: document.querySelector('.shelf-now').getAttribute('aria-label') } }, cards)
            if (Math.abs(after - before) > 0.5) faults.far.push(`${what}: the button moved ${(after - before).toFixed(1)} px`)
            if (s.gap < 0 || s.gap > 240) faults.far.push(`${what}: first card ${Math.round(s.gap)} px below`)
            if (s.sheet || s.y >= deepest || +/, (\d+)/.exec(s.name)?.[1] !== s.cards) faults.far.push(`${what}: ${s.name}, ${s.cards} cards at ${Math.round(s.y)} px${s.sheet ? ', still open' : ''}`)
            await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await wait(400); await by(0)(); await wait(500)
            continue
          }
          const s = await pressed(i, way, by(i), true)
          if (s.y >= deepest) faults.far.push(`${at}, ${names[i]}: still at ${s.y} px`)
          await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await wait(300)
          await bring()
          await by(0)(); await wait(500)
        }
      }

      // The address brings it back, with the place on the page: reload, and Back from another page
      await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await wait(400)
      if (address) {
        await bring()
        const i = Math.min(2, keys - 1)
        await by(i)(); await wait(500)
        await p.evaluate(() => scrollBy({ top: 240, behavior: 'instant' })); await wait(500)
        const [nth, left] = await p.evaluate((c) => window.stands(c), cards)
        const same = () => come(([l, n, c, nth, y]) => { const o = window.row(l)?.querySelector('[aria-checked="true"], [aria-selected="true"]'); return !!o && (o.getAttribute('aria-label') || o.title || o.textContent).startsWith(n) && Math.abs(window.stands(c, nth < 0 ? undefined : nth)[1] - y) < 3 }, [label, names[i], cards, nth, left])
        const where = () => p.evaluate(([c, nth]) => `${window.stands(c, nth < 0 ? undefined : nth)[1]} px, ${location.search}${location.hash}`, [cards, nth])
        await p.reload(); did.returns++
        if (!await same()) faults.back.push(`${at}: reload, ${names[i]}, card ${nth} at ${left} px, came to ${await where()}`)
        await wait(300)
        await p.evaluate(() => { const a = document.querySelector('header a[href="/contact"], footer a[href="/contact"]'); a.click() })
        await come(() => location.pathname === '/contact' && !!document.querySelector('h1'))
        await wait(400)
        await p.goBack(); did.returns++
        if (!await same()) faults.back.push(`${at}: Back, ${names[i]}, card ${nth} at ${left} px, came to ${await where()}`)
      }
      if (old && w === sizes[0][0]) { await open('/contact'); await open(old[0]); const s = await now(); if (s.on !== old[1] || s.y) faults.address.push(`${old[0]} shows ${s.on} at ${s.y} px`) }
      if (search) {
        await open(path + (deep ?? '')); await bring(); await by(2)(); await wait(400)
        const field = p.getByLabel(search[0]).first(); await field.fill(search[1]); await wait(900)
        const s = await now(); if (s.on !== names[0]) faults.search.push(`${at}: ${s.on} while searching`)
        await field.fill(''); await wait(700)
        const back = await now(); if (back.on !== names[2]) faults.search.push(`${at}: ${back.on} afterwards`)
      }
    } catch (err) { faults.unseen.push(`${at}, ${err.message.split('\n')[0]}`) }
    if (errors.length) faults.errors.push(`${at}, ${errors[0]}`)
    await ctx.close()
  }
  await Promise.all(Array.from({ length: full ? 4 : 3 }, async () => { while (jobs.length) await one(jobs.shift()) }))
  await host.close()

  if (!did.presses) faults.unseen.push(`nothing was pressed, KINDS_PAGES is ${process.env.KINDS_PAGES ?? 'not set'}`)
  const say = (what, list) => ok(what, !list.length, list.length ? `${list.length}: ${list.slice(0, full ? 60 : 6).join(' · ')}` : '')
  say(`the row stays where it is, to the pixel (${did.presses} presses)`, faults.moved)
  say('only the chosen kind is there, as many as the row says', faults.shown)
  say('its first card is right below', faults.below)
  say(`from far down as well: the row stands still, the list starts under it (${did.far} times)`, faults.far)
  say('the row is on the first screen', faults.first)
  say('all kinds are in sight, none lower than 44 px', faults.whole)
  say('a heading and its number stand in one line', faults.heads)
  say('the focus stays on the row', faults.focus)
  say('the page never gets wider than the window', faults.wide)
  say('the footer never comes by', faults.foot)
  say('the address names the kind, old links still open it', faults.address)
  say(`a reload and Back bring it back, at the same place (${did.returns} times)`, faults.back)
  say('a search looks through all kinds and gives the chosen one back', faults.search)
  say('no page errors', faults.errors)
  say('every page was seen', faults.unseen)
}
