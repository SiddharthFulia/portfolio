// Small files to try the import with, each with troubles that real files have. The page offers them for download and for a try at once.
//   samples      [{ id, file, title, about, rows, target, troubles, source?, licence?, load }]
//   load()       -> Promise<File>, to be given to readTable() or to a link for saving
// rows: how many the import finds. target: the column to learn. troubles: what is odd about the file, in words for the visitor.
// All but the penguins are invented, from a seed, so everybody gets the same file.
import { chance, exp, sinTurn } from './exact.js'

const file = (name, text, type = 'text/csv') => new File([text], name, { type })
const two = (v) => String(v).padStart(2, '0')
const near = (v, places) => (Math.round(v * 10 ** places) / 10 ** places).toFixed(places)
const comma = (v, places) => near(v, places).replace('.', ',')
const thousands = (whole, sign) => String(whole).replace(/\B(?=(\d{3})+$)/g, sign)
const quote = (v) => (/[",\n]/.test(v) ? `"${v.replaceAll('"', '""')}"` : v)
const dayAfter = (from, days) => new Date(Date.parse(`${from}T00:00:00Z`) + days * 86400000)
const WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

function cafe() {
  const c = chance(21, 'cafe'), lines = ['Café by the river, days of 2026', '', 'date;weekday;temperature;rain (mm);guests;takings']
  for (let i = 0; i < 180; i++) {
    const day = dayAfter('2026-03-01', i), w = day.getUTCDay()
    const warm = 15 + 8 * sinTurn(i / 365) + 3 * c.normal(4 * i), rain = c.even(8 * i + 2) < 0.35 ? 12 * c.even(8 * i + 3) : 0
    const guests = Math.max(8, Math.round(60 + 2.4 * warm - 2.5 * rain + (w === 0 || w === 6 ? 35 : 0) + 9 * c.normal(4 * i + 2)))
    const cents = Math.round(100 * (guests * 8.4 + 30 * c.normal(4 * i + 3)))
    lines.push([`${two(day.getUTCDate())}.${two(day.getUTCMonth() + 1)}.${day.getUTCFullYear()}`, WEEK[w], i % 41 === 17 ? '' : comma(warm, 1), comma(rain, 1), guests, `${thousands(Math.floor(cents / 100), '.')},${two(cents % 100)} €`].join(';'))
  }
  return file('cafe.csv', `\ufeff${lines.join('\r\n')}\r\n`)
}

function customers() {
  const c = chance(22, 'customers'), pick = (list, u) => list[Math.floor(u * list.length)]
  const cities = ['Pune', 'Lyon', 'Leeds', 'Porto', 'Graz'], said = ['', 'asked for an invoice', 'slow, but friendly', 'said "never again", then paid', 'wants a call, not a mail', 'moved house']
  const lines = ['customer id,joined,city,country,plan,monthly fee,storage used,support calls,last remark,left']
  for (let i = 0; i < 400; i++) {
    const u = (j) => c.even(10 * i + j), plan = u(0) < 0.5 ? 0 : u(0) < 0.85 ? 1 : 2, used = Math.round(100 * u(1)), calls = Math.floor(6 * u(2) * u(3) + 0.5), days = Math.floor(1400 * u(4))
    const score = -1.9 + 0.9 * calls - 0.022 * used + (plan === 0 ? 0.6 : 0) + (days > 1000 ? 0.8 : 0), left = u(5) < 1 / (1 + exp(-score))
    const shown = i % 23 === 5 ? ['n/a', '?', ''][Math.floor(i / 23) % 3] : calls
    lines.push([`C-${10000 + 7 * i}`, dayAfter('2022-01-10', days).toISOString().slice(0, 10), pick(cities, u(6)), 'all', ['basic', 'plus', 'business'][plan], ['$9.00', '$19.00', '$1,049.00'][plan], `${used} %`, shown, pick(said, u(7)), left ? 'yes' : 'no'].map(String).map(quote).join(','))
  }
  return file('customers.csv', `${lines.join('\n')}\n`)
}

function machines() {
  const c = chance(23, 'machines'), rows = []
  for (let i = 0; i < 300; i++) {
    const u = (j) => c.even(10 * i + j), hours = Math.round(4000 * u(0)), covered = u(1) < 0.6, warm = 48 + 0.004 * hours + 5 * c.normal(5 * i + 2), shake = 1.2 + 0.0006 * hours + 0.5 * c.normal(5 * i + 3)
    const failed = u(2) < 1 / (1 + exp(-(-11 + 0.13 * warm + 1.1 * shake + (covered ? -0.7 : 0.7))))
    const row = { machine: `M${1 + (i % 12)}`, hours, temperature: i % 37 === 9 ? null : +near(warm, 1), vibration: +near(shake, 2), covered, failed }
    if (i % 53 === 11) delete row.vibration
    rows.push(row)
  }
  return file('machines.json', `${JSON.stringify(rows, null, 1)}\n`, 'application/json')
}

function garden() {
  const c = chance(24, 'garden'), lines = ['plant\tsoil\tsun\twater\twater\theight']
  for (let i = 0; i < 90; i++) {
    const soil = ['clay', 'sand', 'loam'][i % 3], sun = 2 + 8 * c.even(6 * i), morning = 0.2 + 1.3 * c.even(6 * i + 1), evening = 0.2 + 1.3 * c.even(6 * i + 2)
    const tall = 10 + 2.6 * sun + 9 * (morning + evening) + (soil === 'loam' ? 8 : soil === 'sand' ? -5 : 0) + 2 * c.normal(3 * i + 2)
    const cells = [`plant ${i + 1}`, soil, i === 14 ? 'cloudy' : near(sun, 1), near(morning, 2), near(evening, 2), i === 70 ? '1e999' : near(tall, 1)]
    if (i === 30) cells.length = 4
    if (i === 52) cells.push('fell over')
    lines.push(cells.join('\t'))
    if (i === 44) lines.push('')
  }
  return file('garden.tsv', `${lines.join('\n')}\n`, 'text/tab-separated-values')
}

export const samples = [
  {
    id: 'penguins', file: 'penguins.csv', title: 'Penguins as they were published', rows: 344, target: 'species',
    about: '344 penguins of three species, measured in Antarctica from 2007 to 2009, with the real gaps.',
    troubles: ['11 rows have at least one gap, written as NA.', 'Three columns hold words: species, island and sex.', 'The year looks like a number, but says little about a penguin.'],
    source: { name: 'Horst, Hill and Gorman: palmerpenguins', url: 'https://allisonhorst.github.io/palmerpenguins/' }, licence: { name: 'CC0 1.0', url: 'https://creativecommons.org/publicdomain/zero/1.0/' },
    load: async () => file('penguins.csv', (await import('./real/penguins-table.js')).default.text),
  },
  {
    id: 'cafe', file: 'cafe.csv', title: 'Takings of a café', rows: 180, target: 'takings', load: async () => cafe(),
    about: 'Half a year of an invented café, as a table program in Europe saves it.',
    troubles: ['A title and an empty line stand above the table.', 'Semicolons between the cells, and 1.234,50 € for an amount.', 'Dates with the day first.', 'Some days without a temperature.'],
  },
  {
    id: 'customers', file: 'customers.csv', title: 'Customers who left', rows: 400, target: 'left', load: async () => customers(),
    about: '400 invented customers of an invented service. Who leaves, and why?',
    troubles: ['A number of the customer that no model should learn.', 'The same word in every row of a column.', 'Amounts like $1,049.00 and shares like 45 %.', 'Gaps written in three ways: n/a, ? and nothing at all.', 'Remarks with commas and quotes in them.'],
  },
  {
    id: 'machines', file: 'machines.json', title: 'Machines that failed', rows: 300, target: 'failed', load: async () => machines(),
    about: 'Hours, heat and shaking of twelve invented machines, as JSON from a program.',
    troubles: ['JSON instead of rows with separators.', 'Some values are null, and some rows leave a field out.', 'true and false instead of numbers.'],
  },
  {
    id: 'garden', file: 'garden.tsv', title: 'A garden diary', rows: 90, target: 'height', load: async () => garden(),
    about: 'Ninety invented plants, written down by hand and not always with care.',
    troubles: ['Tabs between the cells.', 'Two columns are both called "water".', 'One row is too short, one too long, and one line is empty.', 'A word and an impossible number, 1e999, among the numbers.'],
  },
]
