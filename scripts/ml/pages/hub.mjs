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
  const points = () => page.$eval('.mlh-foot p', (e) => e.textContent.match(/(\d+) of (\d+) points/)?.slice(1).map(Number) ?? [0, 0])
  await page.waitForFunction(() => { const m = document.querySelector('.mlh-foot p').textContent.match(/(\d+) of (\d+) points/); return m && m[1] >= 0.9 * m[2] }, null, { timeout: 60000 }).catch(() => {})
  const [right, of] = await points(); say(of === 190 && right >= 171, '/ml: it gets nine of ten points right', `${right} of ${of}`)
  await page.mouse.click(300, 250); await page.waitForTimeout(700); say((await points())[1] === 190, '/ml: a press beside the words adds nothing', String(await points()))
  await page.mouse.click(1000, 300); await page.waitForTimeout(700); say((await points())[1] === 197, '/ml: a press in the picture adds seven points', String(await points()))
  await page.getByRole('button', { name: 'Add points it does not expect' }).click(); await page.waitForTimeout(700); say((await points())[1] === 204, '/ml: and the button does so too', String(await points()))
  for (const name of ['Rings', 'Corners', 'Spirals', 'Moons']) { await page.locator('.mlh-shapes').getByText(name, { exact: true }).click(); await page.waitForTimeout(500); say(await step(page) < 400, `/ml: ${name} begins anew`) }
  await page.evaluate(() => scrollTo(0, 1400)); await page.waitForTimeout(500)
  const rest = await step(page); await page.waitForTimeout(900)
  say(await step(page) === rest, '/ml: it stops when it is off the screen')

  // five of its 160 are allowed: the box of a turned oval is wider than the oval
  const wide = await page.evaluate(async () => { const out = []; for (const e of document.querySelectorAll('.mlh-drawing')) { e.scrollIntoView({ block: 'center' }); for (let i = 0; i < 40 && !e.childElementCount; i++) await new Promise((r) => setTimeout(r, 50)); const b = e.getBBox(), name = e.closest('a').querySelector('b').textContent; if (!e.childElementCount) out.push(`${name} has none`); else if (b.x < -5 || b.y < -5 || b.x + b.width > 165 || b.y + b.height > 105) out.push(`${name} ${[b.x, b.y, b.x + b.width, b.y + b.height].map(Math.round)}`) } return out })
  say(!wide.length, '/ml: every drawing stays in its card', wide.join(' | '))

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
  for (const [typed, title, many = 1] of [['randm forest', 'Random forest'], ['gausian', 'Gaussian process'], ['logistic regresion', 'Logistic regression'], ['nearest neighbor', 'K nearest neighbours'], ['régression', 'Linear regression', 8], ['clustering', 'K-means', 6], ['classification', 'Logistic regression', 15], ['reinforcement learning', 'Q-learning', 5], ['anomaly', 'Isolation forest'], ['overfitting', 'Early stopping', 5], ['llm', 'Transformer'], ['bagging', 'Random forest'], ['svd', 'Principal component analysis', 2], ['optimizer', 'Gradient descent', 5], ['kmeens', 'K-means'], ['what is overfitting', 'Early stopping', 5], ['how does chatgpt work', 'Transformer'], ['house prices', 'Linear regression', 8], ['beginner', 'K-means', 10], ['machine learning', 'Transformer', MODELS.length]]) { await field.fill(typed); let list = []; for (let i = 0; i < 25 && !(list.includes(title) && list.length >= many); i++) { await page.waitForTimeout(80); list = await cards(page) } say(list.includes(title) && list.length >= many, `/ml: “${typed}” finds ${title}`, `${list.length}: ${list.slice(0, 4).join(', ')}`) }
  await field.fill('brain'); await page.waitForTimeout(500); say((await cards(page)).length < 4, '/ml: “brain” is not read as “train”')
  await field.fill('randm forest'); await page.waitForTimeout(80); say(/These are for random forest/i.test(await page.locator('.mlh-as').innerText()), '/ml: and says what it was read as')
  await field.fill('zebra crossing'); await page.waitForTimeout(600)
  say(await page.getByText('No model fits').isVisible(), '/ml: says when nothing fits'); await shot(on, 'hub-nothing')
  await page.getByRole('button', { name: 'Show all models' }).click(); await page.waitForTimeout(800)
  say((await cards(page)).length === MODELS.length && !page.url().includes('q='), '/ml: and shows all again')
  await page.evaluate(() => scrollTo(0, 0)); await page.getByRole('button', { name: 'Choose a model' }).focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(1200); await page.keyboard.press('Tab')
  say(await page.evaluate(() => document.activeElement.getAttribute('aria-label')) === 'Search the models', '/ml: after “Choose a model” the keyboard is in the shelf')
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
  for (const size of Object.keys(SIZES)) for (const theme of ['dark', 'light']) { const o = await open('/ml', { size, theme }); await o.page.waitForTimeout(800); await look(o)
    const cut = await o.page.evaluate(() => [...document.querySelectorAll('#models .rail')].flatMap((r) => { const b = r.getBoundingClientRect(); return [...r.querySelectorAll('.rail-option')].filter((e) => { const q = e.getBoundingClientRect(); return q.left < b.left - 1 || q.right > b.right + 1 || q.bottom > b.bottom + 1 }).map((e) => e.textContent) }))
    say(!cut.length, `/ml ${size} ${theme}: every level and family is in sight`, cut.join(', ')); await o.close()
  }
}
