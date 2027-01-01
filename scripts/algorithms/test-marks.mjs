// What is marked in "wanted" and "got" (src/algorithms/ui/marks.js).   node scripts/algorithms/test-marks.mjs
import { differ } from '../../src/algorithms/ui/marks.js'
let bad = 0
const marked = (list) => list.map(([text, on]) => (on ? `<${text}>` : text)).join('')
const is = (name, [want, got, loose], [a, b]) => { const r = differ(want, got, loose), ok = marked(r.want) === a && marked(r.got) === b; if (!ok) bad++; console.log(`${ok ? '  ok ' : 'FAIL '} ${name}: ${marked(r.want)}   ${marked(r.got)}`) }
is('one value', ['-3', '0'], ['<-3>', '<0>'])
is('one of several', ['[2, 5, 9]', '[2, 6, 9]'], ['[2, <5>, 9]', '[2, <6>, 9]'])
is('two far apart', ['[1, 2, 3, 4]', '[9, 2, 3, 8]'], ['[<1>, 2, 3, <4>]', '[<9>, 2, 3, <8>]'])
is('one too many', ['[1, 2]', '[1, 2, 2]'], ['[1, 2]', '[1, 2<,> <2>]'])
is('one missing', ['[1, 2, 3]', '[1, 3]'], ['[1, <2,> 3]', '[1, 3]'])
is('nothing', ['[1]', '[]'], ['[<1>]', '[]'])
is('a text', ['"abc"', '"abd"'], ['<"abc">', '<"abd">'])
is('in any order, one wrong', ['[2, 5]', '[5, 3]', true], ['[<2>, 5]', '[5, <3>]'])
is('in any order, one twice', ['[1, 2]', '[2, 1, 1]', true], ['[1, 2]', '[2, 1, <1>]'])
is('the same', ['[1, 2]', '[1, 2]'], ['[1, 2]', '[1, 2]'])
const many = Array.from({ length: 5000 }, (_, i) => i), wrong = many.with(3000, -1), far = differ(JSON.stringify(many), JSON.stringify(wrong))
const ok = far.want.some(([t, on]) => on && t === '3000') && far.got.some(([t, on]) => on && t === '-1') && far.want.reduce((n, [t]) => n + t.length, 0) < 2000
if (!ok) bad++
console.log(`${ok ? '  ok ' : 'FAIL '} 5,000 values: ${far.want[0][0].slice(0, 60)}… marks ${far.want.filter(([, on]) => on).map(([t]) => t)}`)
process.exit(bad ? 1 : 0)
