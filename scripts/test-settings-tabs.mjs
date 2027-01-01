// Clicks through the tabs Agents, Keep-alive, Scoreboards, Rooms, Players, Games and APIs of Settings
// and through the copied Lab code in Chrome, with a server that only pretends
// (scripts/settings/tabs-stand-in.mjs): many things, one, none, and everything that can go wrong.
// Nothing real is touched.
//
//   VITE_BE_URL=http://localhost:3171 npm run build && node scripts/test-settings-tabs.mjs [dist]
//   ONLY='rooms|agents' …   only the parts with such a word in their name
//   SHOTS=some/folder …     also pictures
//   PORT=3170         the page; the stand-ins take the three ports after it
//   BUILT=http://localhost:4199   the address of the API in that build, if it is another one than port 3171
//   SERVED=1          the page is there already, for example from npm run dev
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { standIn } from './settings/tabs-stand-in.mjs'

const PORT = Number(process.env.PORT || 3170), BUILT = process.env.BUILT || 'http://localhost:3171', SHOTS = process.env.SHOTS, ONLY = process.env.ONLY
const wait = (ms) => new Promise((done) => setTimeout(done, ms))
const host = !process.env.SERVED && spawn(process.execPath, [fileURLToPath(new URL('./host.mjs', import.meta.url)), process.argv[2] || 'dist', String(PORT)], { stdio: 'ignore' })
const browser = await chromium.launch({ channel: 'chrome' })
const wrong = []
let good = 0

/** Every button that was there to press, and those that were pressed. Numbers don't count, and the same button of many rows is one. */
const there = new Set(), pressed = new Set()
const keepBook = () => {
  const mine = ':is(.hs, .ag, .hs-over, .ant-modal) :is(button, summary, a.ant-btn)', tab = () => new URLSearchParams(location.search).get('tab')
  const rows = [['.hs-row', 'a row of the list'], ['.ro-match', 'a match'], ['.ag-cover', 'an endpoint'], ['.ag-head', 'a section of endpoints'], ['.hs-more, .hs-rest', null], ['summary.hs-game', 'something of a player'], ['.or-knows > details > summary', 'what it knows'], ['.ag-where button', 'where'], ['.sc-more button', 'Remove a score'], ['.ant-input-clear-icon', 'clear']]
  const nameOf = (b) => {
    if (tab() === 'visualize' && !b.closest('.lc')) return '' // the rest of that tab has a test of its own
    const row = rows.find(([is]) => b.matches(is)), table = b.closest('th') && b.closest('table').getAttribute('aria-label')
    const said = b.getAttribute('aria-label') || b.innerText || b.title, text = (row?.[1] ?? ((b.role === 'radio' && /^[a-z][a-z -]+/i.exec(said)?.[0]) || said)) // a choice without what is counted beside it
      .replace(/\s+/g, ' ').replace(/[\d,.]+/g, 'n').replace(/^Copied$/, tab() === 'agents' ? 'Copy code' : 'Copy').replace(/^(End this room of|Delete) .*/, '$1 …').replace(/^(Larg|Small)est first$/, 'the other way round').trim()
    return text && `${b.closest('.ag') ? 'apis' : tab()}: ${table ? `${table}, by ` : ''}${text}`
  }
  const open = (b) => !b.disabled && b.getAttribute('aria-hidden') !== 'true' && !b.classList.contains('ant-btn-loading') && b.checkVisibility()
  setInterval(() => window.booked([...document.querySelectorAll(mine)].filter(open).map(nameOf), null), 250)
  document.addEventListener('click', (e) => { const b = e.target.closest?.(mine); if (b) window.booked([], nameOf(b)) }, true)
}

const tell = (api, body) => fetch(`http://localhost:${api}/__set`, { method: 'POST', body: JSON.stringify(body) })
/** A page of its own with a fresh server: `set` is what the stand-in is told. */
async function open(api, name, { set = {}, tab, size = [1366, 768], theme = 'dark', token = 'stand-in', ...more } = {}) {
  await tell(api, { fresh: true, speed: 20, ...set })
  const [width, height] = size, phone = width < 800
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: phone, isMobile: phone, colorScheme: theme, permissions: ['clipboard-read', 'clipboard-write'], timezoneId: 'Asia/Kolkata', ...more })
  await context.addInitScript(([t, k]) => { if (!localStorage.getItem('put')) { localStorage.setItem('put', '1'); localStorage.setItem('sid-theme', t); if (k) localStorage.setItem('sid-vault-token', k) } }, [theme, token])
  await context.exposeFunction('booked', (names, hit) => { for (const n of names) if (n) there.add(n); if (hit) { pressed.add(hit); there.add(hit) } }); await context.addInitScript(keepBook)
  await context.route((u) => u.hostname !== 'localhost', (r) => r.abort())
  if (BUILT !== `http://localhost:${api}`) await context.route(`${BUILT}/**`, (r) => r.continue({ url: r.request().url().replace(BUILT, `http://localhost:${api}`) }))
  const page = await context.newPage(), errors = []; page.setDefaultNavigationTimeout(120_000); page.setDefaultTimeout(20_000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_|CORS policy/.test(m.text())) errors.push(m.text().slice(0, 240)) })
  const t = {
    page, context, errors, width,
    set: (body) => tell(api, body),
    asked: async (at) => (await (await fetch(`http://localhost:${api}/__asked`)).json()).data.filter((a) => !at || a.at === at),
    ok: (what, yes, extra = '') => { if (yes) good += 1; else { wrong.push(`${name}: ${what} ${extra}`); console.log(`FAIL  ${name}: ${what}  ${extra}`) } },
    pic: async (as, of) => { if (!SHOTS) return; if (of) await of.evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 90)); await wait(700); await page.screenshot({ path: `${SHOTS}/${name.replace(/\W+/g, '-')}-${as}-${width}-${theme}.png` }) },
    button: (label, exact = true) => page.getByRole('button', { name: label, exact }),
    choice: (label) => page.getByRole('radio', { name: label }),
    region: (label) => page.getByRole('region', { name: label, exact: true }),
    question: page.locator('.ant-modal-confirm'),
    answer: async (text) => { await t.question.getByRole('button', { name: text }).click(); await t.question.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => t.ok('the question closes', false)) },
    sees: async (what, text, ms = 15_000) => { const seen = await page.getByText(text).filter({ visible: true }).first().waitFor({ timeout: ms }).then(() => true, () => false); t.ok(what, seen, seen ? '' : `no "${text}"`); return seen },
    till: async (what, is, ms = 8000) => { const end = Date.now() + ms; let yes; while (!(yes = await is()) && Date.now() < end) await wait(100); t.ok(what, yes) },
    /** On a phone: all rows of a table and few again, the order by the menu, and the other way round. */
    turns: async (label) => {
      const of = page.locator('.tb').filter({ has: page.getByRole('table', { name: label, exact: true }) }), rows = () => of.locator('tbody tr:not(.tb-more)'), few = await rows().count(), top = await rows().first().innerText()
      await of.getByRole('button', { name: /^Show all/ }).click(); t.ok(`${label}: all rows`, await rows().count() > few); await of.getByRole('button', { name: 'Show fewer' }).click(); t.ok(`${label}: and few again`, await rows().count() === few)
      await of.getByRole('button', { name: /^(Larg|Small)est first$/ }).click(); t.ok(`${label}: the other way round`, top !== await rows().first().innerText())
      await of.getByRole('combobox', { name: 'Sort by' }).click(); await page.locator('.ant-select-item-option').last().click(); t.ok(`${label}: another order by the menu`, await of.locator('.ant-select-content, .ant-select-selection-item').first().innerText() !== '')
    },
    /** Presses every head of a table that sorts, both ways round. */
    sorts: async (label) => {
      const table = page.getByRole('table', { name: label, exact: true }), heads = table.locator('th button'), first = () => table.locator('tbody tr').first().innerText()
      for (let i = 0; i < await heads.count(); i += 1) {
        const way = () => table.locator('th').filter({ has: page.getByRole('button') }).nth(i).getAttribute('aria-sort'), name = await heads.nth(i).innerText()
        await heads.nth(i).click(); const one = await way(), top = await first(); await heads.nth(i).click(); const two = await way()
        t.ok(`${label}: ${name} sorts both ways`, one && two && one !== two, `${one} ${two}`)
        if (i === 0) t.ok(`${label}: the other way round another row is first`, top !== await first() || await table.locator('tbody tr').count() === 1)
      }
    },
    /** Room for a finger, and nothing wider than the page or cut off at its edge. */
    fits: async (where) => {
      await wait(350)
      const small = await page.evaluate(() => [...document.querySelectorAll(':is(.hs, .ag, .hs-over, .ant-modal) :is(button, summary, a.ant-btn)')].filter((e) => e.checkVisibility() && !e.closest('.rail, .ant-select, .ag-row-head') && !e.matches('.ant-input-clear-icon, .rail-more')).filter((e) => !(new URLSearchParams(location.search).get('tab') === 'visualize' && !e.closest('.lc'))).map((e) => [e.getBoundingClientRect(), e.ariaLabel || e.innerText.slice(0, 30)]).filter(([r]) => r.height && (r.height < 43.5 || r.width < 31)).map(([r, n]) => `${n} ${Math.round(r.width)}x${Math.round(r.height)}`))
      t.ok(`${where}: every button has 44 px`, !small.length, [...new Set(small)].slice(0, 5).join(', '))
      const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); t.ok(`${where}: nothing is wider than the page`, over <= 0, `${over} px`)
      const out = await page.evaluate(() => [...document.querySelectorAll('.hs > section, .ag > section, .hs-two > section')].filter((e) => e.checkVisibility()).map((e) => e.getBoundingClientRect()).filter((r) => r.left < 4 || r.right > innerWidth - 4).length); t.ok(`${where}: no panel touches the edge`, !out, `${out}`)
      const edges = await page.evaluate(() => { const r = [...document.querySelectorAll('.hs > :is(section, .hs-two, .ro-pair), .ag > section')].filter((e) => e.checkVisibility()).map((e) => e.getBoundingClientRect()); return new Set(r.map((x) => `${Math.round(x.left)} ${Math.round(x.right)}`)).size }); t.ok(`${where}: all panels are as wide as each other`, edges <= 1, `${edges} widths`)
    },
  }
  await page.goto(`http://localhost:${PORT}/settings?tab=${tab}`)
  return t
}

const QUESTIONS = ['What tables exist?', 'Which queues have a backlog?', 'What cron jobs are scheduled?', 'How is the memory looking?', 'Which processes are running?', 'What crashed recently?']
const READ = /It read 20 tables, 8 queues and 11 cron jobs\./
const PARTS = {
  /* ── Agents ── */
  async 'agents talk'(t) {
    const field = t.page.getByLabel('Your question'), said = () => t.page.locator('.or-its'), stream = async () => (await t.asked('POST /api/agents/system/stream')).at(-1)?.body
    await t.sees('the start', 'What would you like to know?'); await t.fits('the start'); await t.pic('start')
    t.ok('without a word nothing can be sent', await t.button('Ask').isDisabled()); t.ok('and there is nothing to clear', await t.button('Start anew').isDisabled())
    for (const [i, q] of QUESTIONS.entries()) { await t.button(q).click(); await t.till(`${q} is answered`, async () => await t.page.getByText(READ).count() === i + 1); t.ok('with the questions before it', (await stream()).history.length === i * 2) }
    t.ok('a table of the answer is a table', await said().last().getByRole('table').getByRole('row').count() === 5); t.ok('its numbers stand on the right', await said().last().locator('td').nth(2).evaluate((e) => /right|end/.test(getComputedStyle(e).textAlign)))
    await t.fits('the conversation'); await t.pic('answer')
    await t.button('Copy code').last().click(); await t.till('the code is copied', async () => /^SELECT name/.test(await t.page.evaluate(() => navigator.clipboard.readText())))
    for (const name of ['GPT-OSS 20B', 'Qwen 27B', 'GPT-OSS 120B']) { await t.choice(name).click(); t.ok(`${name} is chosen`, await t.choice(name).getAttribute('aria-checked') === 'true') }
    await t.choice('GPT-OSS 20B').click(); await field.fill('One line'); await field.press('Shift+Enter'); await field.pressSequentially('and another'); t.ok('Shift and Enter sends nothing', await said().count() === 6)
    await field.press('Enter'); await t.till('Enter sends', async () => await t.page.getByText(READ).count() === 7); const last = await stream(); t.ok('with both lines and the chosen model', last.message === 'One line\nand another' && last.model === 'openai/gpt-oss-20b', JSON.stringify(last.message))
    await t.set({ answer: 'wait', speed: 1 }); await field.fill('Slowly'); await t.button('Ask').click(); await t.sees('it says that it reads', 'Reading the server'); t.ok('meanwhile nothing else can be asked', await field.isDisabled()); await t.pic('reading'); await t.button('Stop').click(); await t.sees('it can be stopped', 'Stopped.')
    await t.page.reload(); await t.sees('after a reload the conversation is here', READ); t.ok('the model, too', await t.choice('GPT-OSS 20B').getAttribute('aria-checked') === 'true')
    await t.button('Start anew').click(); await t.sees('and it can be cleared', 'What would you like to know?'); t.ok('the field has the focus', await field.evaluate((e) => e === document.activeElement))
  },
  async 'agents in trouble'(t) {
    const ask = async (text) => { const field = t.page.getByLabel('Your question'); await field.fill(text); await field.press('Enter') }
    await t.set({ answer: 'off' }); await ask('One'); await t.sees('the reason of the server', 'Groq API key not configured')
    await t.set({ answer: 'breaks' }); await ask('Two'); await t.sees('what broke off says so', /It broke off: The model is busy/); await t.pic('broken')
    await t.set({ answer: 'sse', bad: { stream: 0 } }); await ask('Three'); await t.till('no line: the field is free again', async () => await t.page.getByLabel('Your question').isEnabled() && await t.page.locator('[data-failed]').count() === 3)
    await t.set({ bad: { stream: 'text' } }); await ask('Four'); await t.sees('a web page is no answer', 'The answer could not be read.')
    await t.set({ bad: {}, answer: 'json' }); await ask('Five'); await t.sees('an answer in one piece', 'One answer in one piece.')
    const { history } = (await t.asked('POST /api/agents/system/stream')).at(-1).body; t.ok('what failed isn\'t told to the model', !history.some((m) => m.role === 'assistant'), JSON.stringify(history))
    await t.set({ text: '<img src=x onerror="window.bad=1"> and [a link](javascript:window.bad=2) and | no table', answer: 'sse' }); await ask('Six'); await t.sees('strange words stay words', 'and | no table'); t.ok('and do nothing', await t.page.evaluate(() => !window.bad && !document.querySelector('.or-its img, .or-its a[href^="javascript"]')))
  },
  async 'agents know'(t) {
    await t.sees('tab', 'What it knows right now'); t.ok('nothing is asked before it is opened', !(await t.asked('GET /api/agents/system/context')).length)
    const head = t.page.locator('.or-knows > details > summary'); await head.click(); await t.sees('figures', 'Memory in use'); await t.pic('tables', t.region('What it knows right now')); await t.fits('the tables')
    await t.sorts('Tables'); await t.page.getByRole('table', { name: 'Tables' }).getByRole('button', { name: 'Rows' }).click()
    for (const [name, row] of [['Queues', 'ai_video.dead'], ['Processes', 'face-service'], ['Cron jobs', 'launches_refresh']]) { await t.choice(new RegExp(`^${name}`)).click(); await t.sees(name, row); await t.sorts(name); await t.fits(name); await t.pic(name.toLowerCase().replace(' ', '-'), t.region('What it knows right now')) }
    await t.choice(/^Tables/).click(); await t.button('Read it again').click(); await t.till('it is read again', async () => (await t.asked('GET /api/agents/system/context')).length === 2)
    await t.page.getByText('All of it, as it is sent (JSON)').click(); await t.sees('the whole answer', '"assembledAt"')
    await t.set({ bad: { context: 500 } }); await t.button('Read it again').click(); await t.sees('no new answer: the old one stays', 'This is what it said before.'); t.ok('with its rows', await t.page.getByRole('table', { name: 'Tables' }).count() === 1); await head.click()
  },
  async 'agents know nothing'(t) {
    await t.sees('tab', 'What it knows right now'); await t.page.locator('.or-knows > details > summary').click(); await t.sees('no answer says so', 'The server doesn\'t answer'); await t.pic('none', t.region('What it knows right now'))
    await t.set({ size: 'empty', bad: {} }); await t.button('Try again').click(); for (const [name, text] of [['Tables', 'No tables.'], ['Queues', 'No queues.'], ['Processes', 'No processes.'], ['Cron jobs', 'No cron jobs.']]) { await t.choice(new RegExp(`^${name}`)).click(); await t.sees(`${name}: none`, text) }
  },

  /* ── Keep-alive ── */
  async 'keep-alive'(t) {
    await t.sees('the state in a word', 'Listening'); await t.fits('the tab'); await t.pic('top'); t.ok('twenty runs', /19 of 20/.test(await t.region('Keep-alive').innerText()))
    await t.button('Send one now').click(); await t.sees('it was sent', 'Sent. The answer stands here in a moment.'); await t.till('and the answer comes by itself', async () => /just now|\d+ s ago/.test(await t.page.getByRole('table', { name: 'The last runs' }).locator('tbody tr').first().innerText())); t.ok('by hand', /By hand/.test(await t.page.getByRole('table', { name: 'The last runs' }).locator('tbody tr').first().innerText()))
    await t.sorts('The last runs'); await t.page.getByRole('table', { name: 'The last runs' }).getByRole('button', { name: 'Result' }).click()
    const bad = t.page.getByRole('table', { name: 'The last runs' }).getByRole('row').filter({ hasText: 'Failed' }).first(); await bad.click(); await t.sees('a run opens', 'Number of the message'); await t.sees('with the reason', /aborted|took too long|timeout/i); await t.pic('run', t.page.getByText('The last runs').first()); await bad.getByRole('button', { name: 'Details' }).click(); t.ok('and closes', await t.page.getByText('Number of the message').count() === 0)
    const n = (await t.asked('GET /api/admin/keep-alive/status')).length; await wait(4600); const then = (await t.asked('GET /api/admin/keep-alive/status')).length - n; t.ok('asked every two seconds', then >= 1 && then <= 3, `${then} times in 4.6 s`)
    await t.button('Refresh').click(); await t.set({ consumer: false }); await t.sees('nobody listens any more', 'Nobody listens'); await t.sees('and why', /ECONNREFUSED|5672/); await t.pic('down', t.region('Keep-alive')); await t.button('Send one now').click(); await t.sees('then nothing can be sent', /Nothing was sent\./)
    await t.set({ bad: { alive: 500 } }); await t.sees('no answer: the numbers of before stay', /numbers from before/); await t.set({ bad: {}, consumer: true }); await t.sees('and it comes back by itself', 'Listening')
  },
  async 'city maps'(t) {
    const maps = t.region('City maps'), table = t.page.getByRole('table', { name: 'City maps' }), rows = () => table.locator('tbody tr:not(.tb-more)').count()
    await t.sees('the cities', 'Uttar Pradesh'); const all = await rows(); t.ok('all of them', all > 60, `${all}`); await t.pic('top', maps); await t.sorts('City maps')
    await table.getByRole('button', { name: 'Crossings' }).click(); const numbers = (await table.locator('tbody tr td:nth-child(2)').allInnerTexts()).filter(Boolean).map((x) => Number(x.replace(/,/g, ''))); t.ok('the largest first, by number', numbers.length > 50 && numbers.every((x, i) => !i || x <= numbers[i - 1]))
    const find = t.page.getByLabel('Find a city or a state'); await find.fill('kerala'); await t.till('a state finds its cities', async () => await rows() === 6); await find.fill('zzz'); await t.sees('nothing found', 'No city and no state has these letters.'); await maps.locator('.ant-input-clear-icon').click(); t.ok('the field can be cleared', await find.inputValue() === '')
    await t.choice(/^Empty/).click(); await t.till('the empty ones', async () => await rows() === 7); await t.choice(/^Older/).click(); await t.till('the old ones', async () => await rows() > 5 && await rows() < 40); await t.choice(/^All/).click()
    await table.getByRole('button', { name: 'Details' }).first().click(); await t.sees('a city opens', 'South, west, north, east'); await t.button('Refresh the cities').click()
    await t.button('Fetch all now').click(); await t.sees('it begins', /It has begun/); await t.sees('how far it is', /\d+ of 89/); t.ok('and can\'t be started twice', await t.button('Fetching them').isDisabled()); await wait(600); await t.pic('at-work', maps); await t.fits('at work')
    await t.sees('its end is told, with what failed', /88 cities are fetched, 1 failed/, 25_000); await t.sees('and which one', /Overpass: 504|Gateway/); await t.till('the list is new', async () => /Empty 1|Empty 0/.test(await maps.innerText())); await t.pic('over', maps)
  },
  async 'city maps in trouble'(t) {
    await t.sees('no list', 'The server doesn\'t answer'); await t.pic('none'); t.ok('the rest of the tab is there', await t.page.getByText('Listening').count() === 1); await t.set({ bad: {} }); await t.button('Try again').click(); await t.sees('and then it is', 'Uttar Pradesh')
    await t.set({ sweep: { running: true, total: 89, startedAt: Date.now() - 60_000, ok: Array(40).fill('agra'), failed: [] } }); await t.page.reload(); await t.sees('a run the clock has started is found', '40 of 89'); t.ok('and can\'t be started twice', await t.button('Fetching them').isDisabled())
  },

  /* ── Scoreboards ── */
  async 'scoreboards'(t) {
    const games = t.region('Games'), table = () => t.page.locator('.sc-card table'), rows = () => table().locator('tbody tr:not(.tb-more)')
    await t.sees('the newest', 'Newest scores'); await t.till('fifty of them', async () => await rows().count() === 50); await t.fits('the tab'); await t.pic('top')
    await t.button('Show more').click(); await t.till('and the next fifty', async () => await rows().count() === 100)
    await t.page.getByLabel('Find a game').fill('sok'); await t.till('the search finds one', async () => await games.locator('.hs-row').count() === 1); await t.page.getByLabel('Find a game').fill('zzz'); await t.sees('or none', 'No game of that name has a board.'); await games.locator('.ant-input-clear-icon').click(); await t.page.getByLabel('Find a game').fill('simon'); await t.sees('also one nobody is on', /^Simon/); await games.getByText('1 game nobody is on yet').click(); t.ok('and it folds', !await games.locator('details').evaluate((d) => d.open)); await t.page.getByLabel('Find a game').fill('')
    await games.getByText(/games nobody is on yet/).click(); await t.sees('all those', /Tower Defense|Pac-Man/)
    await games.locator('.hs-row').filter({ hasText: 'Tetris' }).click(); await t.sees('one game', 'The newest one comes first.'); for (const level of ['Easy', 'Hard', 'Newest', 'Medium']) { await t.choice(level).click(); await t.sees(level, level === 'Newest' ? 'The newest one comes first.' : /The best one comes first\./) }
    await t.till('the list of a level', async () => await rows().count() === 50); const best = (await table().locator('tbody tr:not(.tb-more) td:nth-child(2)').allInnerTexts()).map((x) => Number(x.replace(/\D/g, ''))); t.ok('the best first', best.every((x, i) => !i || x <= best[i - 1])); t.ok('with its places', /^1\b/.test(await rows().first().innerText()))
    await rows().nth(1).click(); await t.sees('a score opens', 'It took'); await t.pic('list', t.page.locator('.sc-card'))
    const name = (await rows().nth(1).locator('.sc-who > span').innerText()).trim(); await t.button(`Remove ${name}`).click(); t.ok('the question names it', (await t.question.innerText()).includes(`Remove ${name} from Tetris?`)); t.ok('the harmless answer has the focus', await t.page.evaluate(() => document.activeElement.innerText === 'Keep it')); await t.pic('question'); await t.answer('Keep it'); t.ok('nothing was removed', !(await t.asked()).some((a) => a.at.startsWith('DELETE')))
    await t.button(`Remove ${name}`).click(); await t.answer('Remove'); await t.sees('it is said', `${name} is off the list`); await t.till('and the row is gone', async () => await rows().count() === 49); await t.till('the sums know it', async () => /129 scores/.test(await t.page.locator('.sc-lists').innerText()))
    await rows().nth(5).getByRole('button', { name: 'Details' }).click(); t.ok('the arrow opens it, too', await t.page.locator('.sc-more').count() === 1); await rows().nth(5).getByRole('button', { name: 'Details' }).click(); await t.set({ bad: { line: 500 } }); await rows().nth(2).click(); await t.page.locator('.sc-more button').first().click(); await t.answer('Remove'); await t.sees('a refusal says so', /locked|didn't|problem|wrong/i); t.ok('and the row stays', await rows().count() === 49)
    await games.locator('.hs-row').filter({ hasText: 'Sokoban' }).click(); await t.page.getByRole('combobox', { name: 'Which scores' }).click(); await t.page.locator('.ant-select-item-option').filter({ hasText: 'Level 12' }).click(); await t.sees('many levels are a menu', 'The best one comes first.'); await t.sees('with their unit', /\d+ moves/)
    await games.locator('.hs-row').filter({ hasText: 'All games' }).click(); await t.sees('back to all', 'Newest scores'); await t.button('Refresh').click(); await t.till('asked again', async () => (await t.asked('GET /api/admin/scoreboards')).length >= 3)
    await t.set({ bad: { lines: 500 } }); await games.locator('.hs-row').filter({ hasText: 'Galaga' }).click(); await t.sees('a list that doesn\'t come', 'The server doesn\'t answer'); await t.set({ bad: {} }); await t.button('Try again').click(); await t.till('comes then', async () => await rows().count() > 0)
  },
  async 'scoreboards late answer'(t) {
    await t.sees('tab', 'Newest scores'); await t.set({ slow: 700 }); const games = t.region('Games'); await games.locator('.hs-row').filter({ hasText: 'Tetris' }).click(); await wait(60); await games.locator('.hs-row').filter({ hasText: 'Sokoban' }).click(); await wait(2200)
    t.ok('the later choice counts', /Sokoban/.test(await t.page.locator('.sc-card').innerText()) && /moves/.test(await t.page.locator('.sc-card table').innerText()))
  },
  async 'scoreboards none'(t) { await t.sees('nobody', 'Nobody has put a score on a board yet'); await t.fits('that'); await t.pic('none') },
  async 'scoreboards away'(t) { await t.sees('off', 'The scoreboards aren\'t available right now'); await t.set({ bad: {} }); await t.button('Try again').click(); await t.sees('then here', 'Newest scores'); await t.set({ bad: { boards: 0 } }); await t.button('Refresh').click(); await t.sees('the numbers of before', /numbers from before/) },

  /* ── Rooms ── */
  async 'rooms'(t) {
    const list = t.region('Matches'), rows = () => list.locator('.ro-match').count()
    await t.sees('the open ones', 'Glass Hockey'); await t.fits('the tab'); await t.pic('top'); for (const n of [7, 90, 30]) { await t.choice(`${n} days`).click(); await t.sees(`${n} days`, new RegExp(`in ${n} days`)) }
    const hours = t.page.getByRole('slider', { name: 'Matches by the hour of the day' }); await hours.hover({ position: { x: 300, y: 60 } }); t.ok('an hour says what it was', /between \d\d:30 and \d\d:30/.test(await hours.getAttribute('aria-valuetext')), await hours.getAttribute('aria-valuetext')); await hours.focus(); await t.page.keyboard.press('Home'); t.ok('by key, too', /between 00:30 and 01:30/.test(await hours.getAttribute('aria-valuetext')))
    await t.button('End this room of Ribbon Arena').click(); t.ok('the question says what it does', /This sends 4 people back to the lobby\./.test(await t.question.innerText())); await t.pic('question'); await t.answer('Keep it'); await t.button('End this room of Ribbon Arena').click(); await t.answer('End it'); await t.sees('it is closed', 'The room is closed'); await t.till('and gone', async () => await t.button('End this room of Ribbon Arena').count() === 0)
    await t.page.getByText('The busiest hours').click(); await t.sorts('The busiest hours'); await t.pic('hours', t.region('May more live rooms run at once?'))
    await list.scrollIntoViewIfNeeded(); await t.till('matches', async () => await rows() >= 50); await list.locator('.ro-match').first().click(); await t.till('a match opens', async () => await list.getByRole('list', { name: 'Places' }).first().isVisible()); await t.pic('matches', list); await list.locator('.ro-match').first().click()
    await list.locator('.ro-match').nth(48).scrollIntoViewIfNeeded(); await t.till('the next ones come by scrolling', async () => await rows() >= 100)
    await t.page.getByRole('combobox', { name: 'Game' }).click(); await t.page.locator('.ant-select-item-option').filter({ hasText: 'Wet Paint' }).click(); await t.till('only one game', async () => { const names = await list.locator('.ro-match .hs-who b').allTextContents(); return names.length > 0 && names.every((n) => n === 'Wet Paint') })
    await t.page.getByLabel('A player\'s name').fill('m'); await t.sees('one letter is too few', 'Two letters of a name at least.'); await t.page.getByLabel('A player\'s name').fill('mira'); await t.till('a name finds its matches', async () => { const said = await list.locator('.ro-match .hs-who > span').allTextContents(); return said.length > 0 && said.every((x) => /Mira/.test(x)) })
    t.ok('the name stands in no address', (await t.asked()).some((a) => a.at === 'POST /api/admin/rooms/matches/search' && a.body.q === 'mira') && !(await t.asked()).some((a) => a.ask?.q))
    await t.page.getByLabel('Day', { exact: true }).fill('2020-01-01'); await t.sees('a day without one', 'No match like that.'); await t.page.getByLabel('Day', { exact: true }).fill(''); await list.locator('.ant-input-clear-icon').click(); await t.till('without them all are back', async () => await rows() >= 15)
    const name = t.page.getByLabel(/name.*remove|remove.*name|the name/i).last(); await name.fill('Mira'); await t.button('Remove').click(); t.ok('the question names it', /Remove the name "Mira"\?/.test(await t.question.innerText())); await t.answer('Keep it'); await t.button('Remove').click(); await t.answer('Remove'); await t.sees('it is counted', /Removed \d+ times/)
    const n = (await t.asked('GET /api/admin/rooms')).length; await wait(5600); const then = (await t.asked('GET /api/admin/rooms')).length - n; t.ok('asked every five seconds', then >= 1 && then <= 2, `${then}`); await t.button('Refresh').click()
    await t.set({ bad: { end: 500, names: 500 } }); await t.button('End this room of Chess').click(); await t.answer('End it'); await t.sees('a refusal says so', /locked|didn't|problem|wrong/i); t.ok('and the room stays', await t.button('End this room of Chess').count() === 1)
    await t.set({ bad: { rooms: 0 } }); await t.sees('no answer: what was there stays', /didn't answer|numbers from before/, 12_000)
  },
  async 'rooms none'(t) { await t.sees('nobody', 'Nobody has a table open right now.'); await t.sees('no match', 'Nobody has played a match yet.'); await t.sees('no day', 'No match in these 30 days'); await t.fits('that'); await t.pic('none') },
  async 'rooms away'(t) { await t.sees('off', 'The rooms aren\'t available right now'); await t.pic('away'); await t.set({ bad: {} }); await t.button('Try again').first().click(); await t.sees('then here', 'Glass Hockey') },
  async 'rooms switched off'(t) { await t.sees('it says so', 'the rooms are switched off'); await t.pic('off') },

  /* ── The copied Lab code ── */
  async 'lab copies'(t) {
    const lab = t.region('Copied code of the Lab'); await lab.waitFor({ timeout: 20_000 }); const hero = () => lab.locator('.hs-hero').innerText(); await t.till('a sum', async () => /copies in 12 weeks/.test(await hero())); await t.pic('top', lab); await t.fits('that')
    for (const n of [4, 26, 12]) { await lab.getByRole('radio', { name: `${n} weeks` }).click(); await t.till(`${n} weeks`, async () => new RegExp(`in ${n} weeks`).test(await hero())) }
    const weeks = lab.getByRole('slider', { name: 'Copies by week' }); const all = Number(/[\d,]+/.exec(await hero())[0].replace(',', '')); await weeks.click({ position: { x: 20, y: 80 } }); await t.till('one week is chosen', async () => /in the week of/.test(await hero())); const one = Number(/[\d,]+/.exec(await hero())[0]), bars = (await lab.locator('.lc-lists > div').nth(1).innerText()).match(/^\d+$/gm)?.reduce((n, x) => n + Number(x), 0); t.ok('its numbers are smaller', one < all && one > 0, `${one} of ${all}`); t.ok('and the list adds up to it', bars === one, `${bars} and ${one}`)
    await t.pic('week', lab); await lab.getByRole('button', { name: 'Show all weeks' }).click(); await t.till('all weeks again', async () => /in 12 weeks/.test(await hero())); await weeks.focus(); await t.page.keyboard.press('End'); await t.page.keyboard.press('Enter'); await t.till('by key, too', async () => /this week so far/.test(await hero())); await t.page.keyboard.press('Enter'); await t.till('and back', async () => /in 12 weeks/.test(await hero()))
    await t.button('Refresh the copies').click(); await t.set({ bad: { copies: 500 } }); await lab.getByRole('radio', { name: '26 weeks' }).click(); await t.till('no answer', async () => /doesn't answer|from before/.test(await lab.innerText())); await t.set({ bad: {} }); if (await lab.getByRole('button', { name: 'Try again' }).count()) await lab.getByRole('button', { name: 'Try again' }).click(); await t.till('then it is here', async () => /in 26 weeks/.test(await hero()))
    await t.set({ fresh: true, size: 'empty' }); await t.button('Refresh the copies').click(); await t.till('none', async () => /Nobody has copied any code/.test(await lab.innerText())); await t.pic('none', lab); await t.set({ fresh: true, size: 'one' }); await t.button('Refresh the copies').click(); await t.till('one', async () => /1\s*copy in 26 weeks/.test(await hero()))
  },

  /* ── Players, Games, APIs ── */
  async 'players'(t) {
    await t.sees('the list', 'Newest'); const rows = t.page.getByRole('option'), card = t.page.locator('.hs-two .hs-card'); await t.till('players', async () => await rows.count() >= 50); await t.fits('the tab'); await t.pic('top')
    for (const order of ['Last here', 'Longest played', 'Newest']) { await t.choice(order).click(); await t.till(order, async () => await t.choice(order).getAttribute('aria-checked') === 'true' && await rows.count() >= 50) }
    const find = t.page.getByLabel(/Find a player/); await find.fill('otto'); await t.till('a name finds them', async () => { const names = await rows.locator('.hs-who b').allTextContents(); return names.length === 11 && names.every((n) => n === 'Otto') }); await t.page.locator('.ant-input-clear-icon').click(); await find.fill('zzz'); await t.sees('or nobody', /No ID and no name begins with "zzz"/); await find.fill('')
    await rows.nth(4).click(); await t.till('one player', async () => /Delete this account/.test(await card.innerText())); await t.till('with the games', async () => await card.locator('summary.hs-game').count() > 1); const long = card.locator('summary.hs-game').first(); await long.click(); await t.pic('opened', t.page.locator('.hs-two')); await card.locator('summary.hs-game').last().click(); await t.sees('what is saved', 'Algorithms')
    const more = card.getByText(/more games$/); if (await more.count()) await more.click()
    await card.getByRole('button', { name: 'Delete this account' }).click(); t.ok('the question', /for good\?/.test(await t.question.innerText())); await t.answer('Keep the account'); await card.getByRole('button', { name: 'Delete this account' }).click(); await t.answer(/^Delete /); await t.sees('it is gone', /is deleted$/); await t.button('Refresh').click()
  },
  async 'games'(t) {
    await t.sees('the list', 'Most played'); await t.fits('the tab'); await t.pic('top'); for (const n of [7, 90, 30]) { await t.choice(`${n} days`).click(); await t.sees(`${n} days`, new RegExp(`in ${n} days`)) }
    for (const what of [/^Time played/, /^Likes/, /^Plays/]) { await t.choice(what).first().click(); t.ok(`${what}`, await t.choice(what).first().getAttribute('aria-checked') === 'true'); if (/Likes/.test(`${what}`)) await t.page.getByText(/without a new like in these days/).click() }
    await t.page.locator('.hs-row').nth(2).click(); await t.sees('a game', /^3rd of/); await t.page.getByText(/games not played in these days/).click(); await t.button('Refresh').click(); await t.page.getByRole('link', { name: 'Open the game' }).click(); await t.till('leads to the game', async () => !/settings/.test(t.page.url())); await t.page.goBack()
  },
  async 'apis'(t) {
    await t.sees('the numbers', 'calls in the last 5 minutes'); await t.fits('the tab'); await t.pic('top'); t.ok('few errors aren\'t 0 %', /under 0\.1 %|0\.\d %/.test(await t.page.locator('.ag-lead').first().innerText()))
    for (const span of ['24 hours', '7 days', '60 minutes']) { await t.choice(span).click(); await t.till(span, async () => await t.choice(span).getAttribute('aria-checked') === 'true') }
    const all = t.region('All endpoints'); for (const who of [/^Everyone/, /^Players/, /^Vault/, /^All/]) { await all.getByRole('radio', { name: who }).click(); await wait(150) }
    await t.page.locator('.ag-where button').filter({ hasText: 'The site itself' }).click(); await t.till('a section from above is opened', async () => await all.getByRole('button', { name: /^The site itself/ }).getAttribute('aria-expanded') === 'true')
    await all.getByText('Says that the server lives.').click(); await all.getByRole('button', { name: 'Copy' }).click(); await t.till('its address is copied', async () => /\/api\/health$/.test(await t.page.evaluate(() => navigator.clipboard.readText()))); await all.getByRole('button', { name: 'Try it' }).click(); await t.sees('an answer', /Answer 404|No answer/); await t.pic('opened', all)
    await all.getByText('Opens the vault.').click(); await all.getByRole('button', { name: 'Try it' }).last().click(); await t.sees('a question before it writes', 'Send a real POST?'); await t.answer('Cancel'); await all.getByRole('button', { name: 'Try it' }).last().click(); await t.answer('Send it')
    await t.button(/^The \d endpoints for this$/).click(); await wait(500); const find = t.page.getByLabel('Find an endpoint by address, word or page'); await find.fill('launches'); await t.till('the search finds', async () => await all.locator('.ag-row').count() === 1); const head = all.locator('.ag-head').first(); await head.click(); t.ok('a section closes', await head.getAttribute('aria-expanded') === 'false'); await head.click(); t.ok('and opens', await head.getAttribute('aria-expanded') === 'true'); await t.page.locator('.ant-input-clear-icon').click(); await find.fill('qqq'); await t.sees('or nothing', 'Nothing here is called that.'); await t.button('Show all again').click(); await t.till('all again', async () => await all.locator('.ag-section').count() === 6)
    await t.page.getByRole('link', { name: 'All rooms' }).click(); await t.sees('the rooms', 'Open now')
  },
  async 'apis away'(t) { await t.sees('no guide', 'The server doesn\'t answer'); await t.set({ bad: { live: 500 } }); await t.button('Ask now').click(); await t.sees('the guide without numbers', /All 16 endpoints/); await t.pic('no-numbers'); const again = t.button('Try again'); if (await again.count()) { await t.set({ bad: {} }); await again.first().click(); await t.sees('then with them', 'calls in the last 5 minutes') } },

  /* ── In general ── */
  async 'vault closed'(t) { await wait(1500); for (const tab of ['rooms', 'agents', 'keepalive', 'scoreboards']) { await t.page.goto(`http://localhost:${PORT}/settings?tab=${tab}`); await wait(700); t.ok(`${tab}: nothing is asked without the vault`, !(await t.asked()).some((a) => a.at.includes('/admin/') || a.at.includes('/agents/'))) } },
  async 'by keys'(t) {
    await t.sees('tab', 'Uttar Pradesh'); const table = t.page.getByRole('table', { name: 'City maps' }); await table.getByRole('button', { name: 'City' }).focus(); await t.page.keyboard.press('Enter'); t.ok('a table is sorted by key', await table.locator('th').first().getAttribute('aria-sort') === 'descending')
    await table.getByRole('button', { name: 'Details' }).first().focus(); await t.page.keyboard.press('Space'); await t.sees('a row opens by key', 'South, west, north, east'); t.ok('the focus can be seen', await t.page.evaluate(() => { const s = getComputedStyle(document.activeElement); return s.outlineStyle !== 'none' || s.boxShadow !== 'none' }))
    const still = await t.page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.target?.closest?.('.hs') && a.effect.getComputedTiming().duration > 20).map((a) => `${a.animationName ?? a.transitionProperty} of ${a.effect.target.tagName}`)); t.ok('with less motion nothing moves', !still.length, [...new Set(still)].join(', '))
  },
}

/** Every tab at every other size: does it fit, and do rows, cards and the detail over the list work there? */
const way = async (t) => {
  const go = async (tab, text) => { await t.page.goto(`http://localhost:${PORT}/settings?tab=${tab}`); await t.sees(tab, text); await wait(500); await t.fits(tab); await t.pic(tab, t.page.locator('.hs, .ag').first()) }, narrow = t.width < 1024
  const over = t.page.locator('.hs-over[open]'), back = async (label) => { await t.button(label).click(); await t.till('back to the list', async () => await over.count() === 0) }
  await go('agents', 'What would you like to know?'); t.ok('the start is seen in one piece', await t.page.locator('.or-thread').evaluate((e) => e.scrollTop === 0 && e.scrollHeight <= e.clientHeight + 1)); await t.button(QUESTIONS[0]).click(); await t.sees('an answer', READ); await t.fits('a conversation'); await t.pic('agents-answer')
  if (t.width < 640) { await t.page.getByText('More questions').click(); await t.fits('more questions'); await t.button(QUESTIONS[4]).click(); await t.till('answered, too', async () => await t.page.getByText(READ).count() === 2) }
  await t.page.locator('.or-knows > details > summary').click(); await t.sees('what it knows', 'Memory in use'); await t.fits('what it knows'); await t.pic('agents-knows', t.region('What it knows right now')); if (t.width < 640) await t.turns('Tables')
  await go('keepalive', 'Listening'); await t.sees('the cities', 'Uttar Pradesh'); const run = t.page.getByRole('table', { name: 'The last runs' }).getByRole('button', { name: 'Details' }).first(); await run.click(); await t.fits('an opened run'); await t.pic('keepalive-run', t.page.getByText('The last runs').first()); await t.pic('keepalive-cities', t.region('City maps')); if (t.width < 640) for (const label of ['The last runs', 'City maps']) await t.turns(label)
  await go('scoreboards', 'Scoreboards'); await t.page.locator('.hs-row').filter({ hasText: 'Tetris' }).click(); await t.choice('Medium').click(); await t.sees('a list', 'The best one comes first.'); await t.page.locator('.sc-card tbody tr').nth(1).click(); await t.sees('an opened score', 'Reached'); await t.fits('an opened score'); await t.pic('scoreboards-game', narrow ? undefined : t.page.locator('.hs-two'))
  await t.page.locator('.sc-more button').first().click(); await t.fits('a question'); await t.pic('scoreboards-question'); await t.answer('Keep it'); if (narrow) { t.ok('the list is still there', await over.count() === 1); await back('All games') }
  await go('rooms', 'Glass Hockey'); const list = t.region('Matches'); await list.scrollIntoViewIfNeeded(); await t.till('matches', async () => await list.locator('.ro-match').count() >= 20); await list.locator('.ro-match').nth(2).click(); await wait(300); await t.fits('an opened match'); await t.pic('rooms-matches', list); await t.page.getByText('The busiest hours').click(); await t.fits('the busiest hours'); await t.pic('rooms-hours', t.region('May more live rooms run at once?')); if (t.width < 640) await t.turns('The busiest hours')
  await go('players', 'Newest'); await t.page.getByRole('option').nth(1).click(); await t.sees('a player', 'Delete this account'); await t.fits('a player'); await t.pic('players-one', narrow ? undefined : t.page.locator('.hs-two')); if (narrow) await back('All players')
  await go('games', 'Most played'); await t.page.locator('.hs-row').nth(1).click(); await t.sees('a game', /^2nd of/); await t.pic('games-one', narrow ? undefined : t.page.locator('.hs-two')); if (narrow) await back('All games')
  await go('apis', 'calls in the last 5 minutes'); await t.page.goto(`http://localhost:${PORT}/settings?tab=visualize`); const lab = t.region('Copied code of the Lab'); await lab.waitFor({ timeout: 20_000 }); await t.till('copies', async () => /copies/.test(await lab.innerText())); await t.pic('lab', lab)
}
const HOW = {
  'agents talk': { tab: 'agents' }, 'agents in trouble': { tab: 'agents' }, 'agents know': { tab: 'agents' }, 'agents know nothing': { tab: 'agents', set: { bad: { context: 500 } } },
  'keep-alive': { tab: 'keepalive' }, 'city maps': { tab: 'keepalive', set: { speed: 8 } }, 'city maps in trouble': { tab: 'keepalive', set: { bad: { cities: 500 } } },
  scoreboards: { tab: 'scoreboards' }, 'scoreboards late answer': { tab: 'scoreboards' }, 'scoreboards none': { tab: 'scoreboards', set: { size: 'empty' } }, 'scoreboards away': { tab: 'scoreboards', set: { bad: { boards: 503 } }, theme: 'light' },
  rooms: { tab: 'rooms' }, 'rooms none': { tab: 'rooms', set: { size: 'empty' }, theme: 'light' }, 'rooms away': { tab: 'rooms', set: { bad: { rooms: 503 } } }, 'rooms switched off': { tab: 'rooms', set: { off: true, size: 'empty' } },
  'lab copies': { tab: 'visualize' }, players: { tab: 'players' }, games: { tab: 'games' }, apis: { tab: 'apis' }, 'apis away': { tab: 'apis', set: { bad: { guide: 500 } } },
  'vault closed': { tab: 'rooms', token: null }, 'by keys': { tab: 'keepalive', reducedMotion: 'reduce' },
}
for (const [w, h, theme] of [[320, 640, 'light'], [320, 640, 'dark'], [390, 844, 'dark'], [390, 844, 'light'], [768, 1024, 'light'], [768, 1024, 'dark'], [1366, 768, 'light'], [1920, 1080, 'dark'], [1920, 1080, 'light']]) { PARTS[`at ${w} ${theme}`] = way; HOW[`at ${w} ${theme}`] = { tab: 'agents', size: [w, h], theme } }

const todo = Object.keys(PARTS).filter((name) => !ONLY || new RegExp(ONLY).test(name)), started = Date.now()
async function lane(api) {
  const server = await standIn(api)
  for (let name; (name = todo.shift());) {
    let t
    try {
      t = await open(api, name, HOW[name]);
      await PARTS[name](t); await wait(300)
      t.ok('no error in the page', !t.errors.length, t.errors.slice(0, 2).join(' | '))
    } catch (e) { wrong.push(`${name}: ${e.message}`); console.log(`FAIL  ${name}: ${e.message.split('\n').slice(0, 4).join(' ')}`); await t?.pic('stuck') } finally { await t?.context.close() }
    console.log(`${Math.round((Date.now() - started) / 1000)} s  ${name}`)
  }
  server.stop()
}
try { await Promise.all([1, 2, 3].map((n) => lane(PORT + n))) } finally { await browser.close(); if (host) host.kill() }
const left = [...there].filter((n) => !pressed.has(n)).sort(); if (!ONLY) { if (left.length) wrong.push('buttons'); else good += 1 }
console.log(`${there.size} buttons, ${left.length ? `never pressed: ${left.join(' | ')}` : 'every one was pressed'}`)
console.log(`${good} checks are fine, ${wrong.length} are not.`)
process.exit(wrong.length ? 1 : 0)
