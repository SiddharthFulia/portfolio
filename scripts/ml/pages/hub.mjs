// /ml: the picture that learns, the shelf with search, level and family, the ways on.
import { MODELS } from '../../../src/ml/list.js'
import { FAMILIES } from '../../../src/ml/families.js'
import { SIZES, look, open, pressAll, quiet, say, shot } from './kit.mjs'

const step = (page) => page.$eval('.mlh-foot .ml-num', (e) => +e.textContent.replace(/\D/g, ''))
const cards = (page) => page.$$eval('.mlh-cards .mlh-card b', (l) => l.map((e) => e.textContent))

export default async function hub() {
  const on = await open('/ml'), { page } = on
  await page.waitForFunction(() => /[1-9]/.test(document.querySelector('.mlh-foot .ml-num')?.textContent), null, { timeout: 60000 }).catch(() => {})
  const first = await step(page); await page.waitForTimeout(900)
  say(first > 0 && await step(page) > first, '/ml: the picture learns while one looks')
  await page.waitForFunction(() => /(9\d|100) of 100/.test(document.querySelector('.mlh-foot p').textContent), null, { timeout: 60000 }).catch(() => {})
  const right = await page.$eval('.mlh-foot p', (e) => e.textContent)
  say(/(9\d|100) of 100/.test(right), '/ml: it gets nine of ten points right', right)
  await page.mouse.click(1000, 300); await page.waitForTimeout(500)
  for (const name of ['Rings', 'Corners', 'Spirals', 'Moons']) { await page.locator('.mlh-shapes').getByText(name, { exact: true }).click(); await page.waitForTimeout(500); say(await step(page) < 400, `/ml: ${name} begins anew`) }
  await page.evaluate(() => scrollTo(0, 1400)); await page.waitForTimeout(500)
  const rest = await step(page); await page.waitForTimeout(900)
  say(await step(page) === rest, '/ml: it stops when it is off the screen')

  // the shelf: everything there, and no choice moves the page
  say((await cards(page)).length === MODELS.length, '/ml: a card for every model', `${(await cards(page)).length} of ${MODELS.length}`)
  const links = await page.$$eval('.mlh-cards a', (l) => l.map((a) => a.getAttribute('href')))
  say(MODELS.every((m) => links.includes(`/ml/${m.slug}`)), '/ml: each leads to its page')
  for (const f of FAMILIES.filter((f) => MODELS.some((m) => m.family === f.id))) {
    await page.locator('.mlh-families').getByText(f.name, { exact: true }).scrollIntoViewIfNeeded()
    const y = await page.evaluate(() => scrollY)
    await page.locator('.mlh-families').getByText(f.name, { exact: true }).click(); await page.waitForTimeout(350)
    const shown = await cards(page), want = MODELS.filter((m) => m.family === f.id).length
    say(shown.length === want, `/ml: ${f.name} shows its ${want}`, String(shown.length))
    say(Math.abs(await page.evaluate(() => scrollY) - y) < 2, `/ml: ${f.name} does not move the page`)
    say(page.url().includes(`family=${f.id}`), `/ml: ${f.name} stands in the address`)
  }
  await page.locator('.mlh-families').getByText('All', { exact: true }).click()
  for (const [n, name] of [[1, 'Beginner'], [2, 'Intermediate'], [3, 'Advanced']]) {
    await page.locator('.mlh-bar').getByText(name, { exact: true }).click(); await page.waitForTimeout(300)
    say((await cards(page)).length === MODELS.filter((m) => m.level === n).length, `/ml: the level “${name}”`)
  }
  await page.locator('.mlh-bar').getByText('All levels').click()
  const field = page.getByLabel('Search the models')
  for (const m of MODELS) for (const name of [m.title, ...m.also]) { await field.fill(name); await page.waitForTimeout(60); const list = await cards(page); say(list.slice(0, 3).includes(m.title), `/ml: “${name}” finds ${m.title}`, list.slice(0, 3).join(', ')) }
  await field.fill('zebra crossing'); await page.waitForTimeout(600)
  say(await page.getByText('No model fits').isVisible(), '/ml: says when nothing fits'); await shot(on, 'hub-nothing')
  await page.getByRole('button', { name: 'Show all models' }).click(); await page.waitForTimeout(800)
  say((await cards(page)).length === MODELS.length && !page.url().includes('q='), '/ml: and shows all again')
  await pressAll(on)
  await page.getByRole('button', { name: 'Train on your data' }).click(); await page.waitForURL('**/ml/studio'); quiet(on, 'on the way to the studio')
  await on.close()

  const link = await open('/ml?family=linear#models')
  await link.page.waitForTimeout(900)
  say((await cards(link.page)).length === MODELS.filter((m) => m.family === 'linear').length && await link.page.evaluate(() => scrollY) > 300, '/ml: a link to a family opens it')
  await link.close()
  const calm = await open('/ml', { calm: true }); await calm.page.waitForTimeout(3000)
  const at = await step(calm.page); await calm.page.waitForTimeout(600)
  say(at > 50 && await step(calm.page) === at, '/ml: with less movement the finished picture stands still'); await shot(calm, 'hub-calm'); await calm.close()
  for (const size of Object.keys(SIZES)) for (const theme of ['dark', 'light']) { const o = await open('/ml', { size, theme }); await o.page.waitForTimeout(800); await look(o); await o.close() }
}
