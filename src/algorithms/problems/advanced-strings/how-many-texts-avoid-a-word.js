const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const some = (n) => (n === 1 ? '1 ribbon' : `${n} ribbons`)
// How many stripes of the mark the end of a ribbon already has
const doneOf = (ribbon, mark) => { let k = Math.min(ribbon.length, mark.length); while (!ribbon.endsWith(mark.slice(0, k))) k--; return k }
const allRibbons = (n, colours) => range(0, n).reduce((list) => list.flatMap((x) => [...colours].map((c) => x + c)), [''])
// Two allowed ribbons with the same number, if possible with different ends
function twins(colours, mark) {
  const keep = mark.length - 1
  for (const strict of [true, false]) for (let n = 1; n <= 5; n++) {
    const list = allRibbons(n, colours).filter((x) => !x.includes(mark)).map((x) => [x, doneOf(x, mark)])
    for (const [x, k] of list) { const other = k && list.find(([y, j]) => j === k && y !== x && (!strict || y.slice(-keep) !== x.slice(-keep))); if (other) return [x, other[0], k] }
  }
  return null
}
// At most nine ends, the one in question among them
const few = (pairs, key) => { if (pairs.length <= 9) return pairs; const i = Math.max(0, pairs.findIndex(([k]) => k === key)), from = Math.min(Math.max(0, i - 4), pairs.length - 8); return [...pairs.slice(from, from + 8), ['…', '']] }

const rest = (sum) => (sum > 99999 ? ` Divided by 100,000 that leaves ${sum % 100000}.` : '')

export default {
  rank: 767,
  title: 'How many texts avoid a word',
  known: ['string matching automaton'],
  also: ['count strings without a given substring', 'strings that do not contain a pattern', 'KMP dynamic programming', 'forbidden substring'],
  level: 'very hard',
  sections: ['dp-advanced'],
  tags: ['string matching', 'dynamic programming', 'counting'],
  topics: ['kmp'],
  about: 'A weaver makes striped ribbons, but the mark of another workshop must not show up in them. How many different ribbons are left?',

  task: [
    'A weaver makes ribbons of coloured stripes. Another workshop has protected its mark, for example red, blue, red: `rbr`. These stripes must not follow each other anywhere in a ribbon, neither at the ends nor in the middle.',
    'You get the number of `stripes`, the `colours`, one letter for each, and the `mark`. How many different ribbons with so many stripes are allowed? A ribbon has a left and a right end, so `rrb` and `brr` are two different ones.',
    'With many stripes there are more ribbons than anybody can write down. So keep the result short and leave out all digits before the last five. In other words, divide by 100,000 and return what remains.',
  ],
  call: {
    name: 'countRibbons',
    takes: {
      stripes: { type: 'int', label: 'Stripes', min: 1, max: 5000, most: 6 },
      colours: { type: 'string', label: 'Colours', least: 1, upTo: 26, most: 3, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      mark: { type: 'string', label: 'Mark', least: 1, upTo: 20, most: 4, letters: 'a-z', lettersSay: 'only small letters from a to z' },
    },
    gives: 'int',
    valid({ colours, mark }) {
      if (new Set(colours).size < colours.length) return 'Colours: each letter may stand there only once.'
      const odd = [...mark].find((x) => !colours.includes(x))
      if (odd) return `Mark: ${odd} is not among the colours.`
    },
  },
  examples: [
    { in: { stripes: 4, colours: 'rb', mark: 'rbr' }, out: 12, why: 'There are 16 ribbons with 4 stripes. Four of them show the mark: rbrr, rbrb, rrbr and brbr.' },
    { in: { stripes: 3, colours: 'rb', mark: 'rr' }, out: 5, why: 'Of the 8 ribbons only rrr, rrb and brr have two red stripes side by side.' },
    { in: { stripes: 3, colours: 'rb', mark: 'rb' }, out: 4, why: 'The mark has two stripes again, but now one ribbon less is allowed: rbr, rbb, rrb and brb show it. The mark “rr” stands twice in rrr, so its copies need fewer ribbons.' },
    { in: { stripes: 2, colours: 'rbg', mark: 'gb' }, out: 8, why: 'With three colours there are 9 ribbons of 2 stripes. Only gb itself is forbidden.' },
  ],
  limits: [
    { is: '1 to 5,000 stripes', so: 'With two colours that would be a number of ribbons with 1,506 digits. Nobody can look at them one by one.' },
    { is: '1 to 26 colours' },
    { is: '1 to 20 stripes in the mark', so: 'The last 19 stripes of a ribbon can look in 524,288 ways, even with two colours only.' },
  ],
  hints: [
    'Weave from left to right. The ribbon has no mark so far, and one more stripe is added. How far back do you have to look to know whether the mark is complete now?',
    'Two ribbons with different beginnings and the same end have the same future. So they need not be kept one by one, a counter for both is enough.',
    'What of the end is really needed? With the mark `rbr` it makes no difference whether a ribbon ends in “rr” or in “br”. Which number tells you all you need?',
  ],
  asks: {
    views: { ribbon: { type: 'row', label: 'a ribbon', index: false }, mark: { type: 'row', label: 'the mark, laid under it', index: false } },
    *steps({ mark }) {
      const draw = (say, ribbon, tone, shift, low = {}) => ({ say, ribbon: { cells: ribbon, tone }, mark: { cells: mark, shift, tone: low } })
      yield draw('Here a ribbon has 4 stripes, each red or blue. The mark of the other workshop is red, blue, red.', 'rbbr', {}, 0)
      yield draw('This ribbon is allowed. It has the colours of the mark, but the three do not follow each other directly.', 'rbbr', { good: [0, 1, 2, 3] }, 0, { good: [0, 1], bad: [2] })
      yield draw('This one is not allowed: from the second stripe on it shows the whole mark.', 'brbr', { bad: [1, 2, 3] }, 1, { bad: [0, 1, 2] })
      yield draw('The place makes no difference. The mark at the front is forbidden as well.', 'rbrr', { bad: [0, 1, 2] }, 0, { bad: [0, 1, 2] })
      yield draw('Two colours and 4 stripes make 16 ribbons, and 4 of them show the mark. Asked for is the number of all others: 12.', 'rrrr', { good: [0, 1, 2, 3] }, 0)
    },
  },
  hidden: [
    { name: 'One stripe, one ribbon left', in: { stripes: 1, colours: 'rb', mark: 'r' }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'A single stripe is the mark', in: { stripes: 4, colours: 'rbg', mark: 'b' }, breaks: 'Code that subtracts each place of the mark, also when it is there twice.', catches: ['Subtracts each place of the mark, also when it is there twice', 'Forbids the mark only at the end of the ribbon'] },
    { name: 'Only one colour', in: { stripes: 5, colours: 'r', mark: 'rr' }, breaks: 'Code that subtracts each place of the mark, also when it is there twice.', catches: ['Subtracts each place of the mark, also when it is there twice'] },
    { name: 'One colour, mark longer than the ribbon', in: { stripes: 3, colours: 'r', mark: 'rrrr' }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'The mark is the whole ribbon', in: { stripes: 4, colours: 'rb', mark: 'rrbb' }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'A mark with 20 stripes', in: { stripes: 5, colours: 'rb', mark: 'rbrbrbrbrbrbrbrbrbrb' }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'The mark overlaps itself', in: { stripes: 6, colours: 'rb', mark: 'rbrb' }, breaks: 'Code that goes back to 0 after every stripe that does not fit.', catches: ['Subtracts each place of the mark, also when it is there twice', 'Goes back to 0 after every stripe that does not fit', 'Forbids the mark only at the end of the ribbon'] },
    { name: 'A wrong stripe that still helps', in: { stripes: 6, colours: 'rb', mark: 'rrbr' }, breaks: 'Code that forbids the mark only at the end of the ribbon.', catches: ['Goes back to 0 after every stripe that does not fit', 'Forbids the mark only at the end of the ribbon'] },
    { name: 'All 26 colours', in: { stripes: 2, colours: 'abcdefghijklmnopqrstuvwxyz', mark: 'zz' }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'More than five digits', in: { stripes: 17, colours: 'rb', mark: 'rbrrbrrbr' }, breaks: 'Code that gives the whole number and not its last five digits.', catches: ['Subtracts each place of the mark, also when it is there twice', 'Goes back to 0 after every stripe that does not fit', 'Forbids the mark only at the end of the ribbon', 'Gives the whole number and not its last five digits'] },
    { name: 'Random, size 5,000', size: 5000, make: 'random', breaks: 'Ways that are right but too slow. “Weave every ribbon and look at it” does not get through here.', catches: ['weave-them-all', 'Subtracts each place of the mark, also when it is there twice', 'Goes back to 0 after every stripe that does not fit', 'Forbids the mark only at the end of the ribbon', 'Gives the whole number and not its last five digits'] },
    { name: 'Hardest, size 5,000', size: 5000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Weave every ribbon and look at it” does not get through here.', catches: ['weave-them-all', 'Subtracts each place of the mark, also when it is there twice', 'Forbids the mark only at the end of the ribbon'] },
  ],
  random(r, n = r.int(1, 6)) {
    const big = n > 6, a = big ? r.int(2, 4) : r.int(1, 3), colours = r.shuffle([...'rbgy']).slice(0, a).join('')
    const long = big ? r.int(2, [0, 0, 9, 6, 4][a]) : r.int(1, 4), piece = r.word(r.int(1, long), colours)
    return { stripes: n, colours, mark: r.chance(0.5) ? r.word(long, colours) : piece.repeat(long).slice(0, long) }
  },
  worst: (n) => ({ stripes: n, colours: 'rb', mark: 'rrrrrrrrr' }),

  approaches: [
    {
      id: 'weave-them-all',
      name: 'Weave every ribbon and look at it',
      time: 'O(n · m · aⁿ)', space: 'O(n²)',
      cost: 'n is the number of stripes, a the number of colours, m the length of the mark. There are aⁿ ribbons, and in each one the mark is looked for at up to n places. With 40 stripes and two colours that is a trillion. Each open call keeps its own beginning.',
      idea: 'Begin with an empty ribbon and add each colour in turn, then again each colour to all of these, until all stripes are there. Each finished ribbon is searched for the mark. If it is not in it, the ribbon counts.',
      right: 'For every stripe every colour is tried, so each possible ribbon is made exactly once. And the search looks at each place where the mark could begin. So nothing is forgotten and nothing counts twice.',
      use: 'For very few stripes, and to check a quicker way with small numbers.',
      views: { ribbons: { type: 'grid', label: 'all ribbons, one after the other' } },
      *steps({ stripes, colours, mark }) {
        const all = allRibbons(stripes, colours), a = colours.length, wide = Math.min(all.length, a === 2 ? 4 : a), rows = range(0, all.length / wide).map((r) => all.slice(r * wide, (r + 1) * wide)), high = 6
        let allowed = 0
        const seen = {}
        const draw = (r) => {
          const from = Math.min(Math.max(0, r - high + 1), Math.max(0, rows.length - high)), part = rows.slice(from, from + high), tone = { good: [], bad: [] }
          part.forEach((row, y) => row.forEach((x, c) => { if (seen[x]) tone[seen[x]].push([y, c]) }))
          return { rows: part, tone }
        }
        yield { at: 'grow', say: `Wanted is how many ribbons do not show the mark “${mark}”. ${all.length === 1 ? 'One colour only makes one ribbon.' : `${a === 1 ? 'One colour' : `${a} colours`} and ${stripes === 1 ? '1 stripe' : `${stripes} stripes`} make ${some(all.length)}.`} Look at each one.`, vars: { allowed }, ribbons: draw(0) }
        for (const [r, row] of rows.entries()) {
          const bad = row.filter((x) => x.includes(mark))
          row.forEach((x) => { seen[x] = x.includes(mark) ? 'bad' : 'good' })
          allowed += row.length - bad.length
          yield { at: 'check', say: `${row.join(', ')}: ${bad.length === row.length ? (row.length === 1 ? 'it shows the mark' : 'all of them show the mark') : bad.length ? `${bad.join(' and ')} ${bad.length === 1 ? 'shows' : 'show'} the mark` : 'no mark'}. So far ${allowed} allowed.`, vars: { allowed }, ribbons: draw(r) }
        }
        yield { at: 'end', say: `Every ribbon was looked at. ${allowed} of ${all.length} ${allowed === 1 ? 'is' : 'are'} allowed.${rest(allowed)} One stripe more would mean ${a === 1 ? 'the same work again' : `${a === 2 ? 'twice' : `${a} times`} as many ribbons`}.`, vars: { allowed }, ribbons: draw(rows.length - 1) }
        return allowed % 100000
      },
      code: {
        python: `
def count_ribbons(stripes, colours, mark):
    def weave(ribbon):
        if len(ribbon) == stripes:
            return 0 if mark in ribbon else 1                  #@ check
        return sum(weave(ribbon + c) for c in colours)         #@ grow

    return weave("") % 100000                                  #@ end
`,
        js: `
function countRibbons(stripes, colours, mark) {
  function weave(ribbon) {
    if (ribbon.length === stripes) {
      return ribbon.includes(mark) ? 0 : 1;                    //@ check
    }
    let allowed = 0;
    for (const c of colours) allowed += weave(ribbon + c);     //@ grow
    return allowed;
  }
  return weave('') % 100000;                                   //@ end
}
`,
        java: `
class Solution {
  static int countRibbons(int stripes, String colours, String mark) {
    return (int) (weave("", stripes, colours, mark) % 100000);   //@ end
  }

  static long weave(String ribbon, int stripes, String colours, String mark) {
    if (ribbon.length() == stripes) {
      return ribbon.contains(mark) ? 0 : 1;                    //@ check
    }
    long allowed = 0;
    for (char c : colours.toCharArray()) {
      allowed += weave(ribbon + c, stripes, colours, mark);    //@ grow
    }
    return allowed;
  }
}
`,
        cpp: `
#include <string>
using namespace std;

long long weave(const string& ribbon, int stripes, const string& colours,
                const string& mark) {
  if ((int)ribbon.size() == stripes) {
    return ribbon.find(mark) == string::npos ? 1 : 0;          //@ check
  }
  long long allowed = 0;
  for (char c : colours) {
    allowed += weave(ribbon + c, stripes, colours, mark);      //@ grow
  }
  return allowed;
}

int countRibbons(int stripes, const string& colours, const string& mark) {
  return weave("", stripes, colours, mark) % 100000;           //@ end
}
`,
      },
    },
    {
      id: 'count-by-the-last-stripes',
      name: 'Keep only the last stripes and a counter',
      time: 'O(n · aᵐ)', space: 'O(aᵐ)',
      growth: false,
      cost: 'The last m − 1 stripes can look in up to aᵐ⁻¹ ways, and each of them gets every colour once for each stripe. For a mark with 3 stripes that is nothing, for one with 20 it is half a million counters.',
      idea: [
        'Weave all ribbons at the same time, stripe by stripe. When a new stripe comes, the mark is complete only if the last m stripes are the mark. So of the ribbon before, only the last m − 1 stripes count.',
        'Two ribbons that agree in these have the same future, whatever their beginnings look like. So write down each end only once, with the number of ribbons that have it.',
        'For each new stripe go through all ends and add every colour. If the mark is complete, these ribbons are out. Otherwise drop the oldest stripe of the end and add the number to the new end.',
      ],
      right: 'Every allowed ribbon is one allowed ribbon with one stripe less, plus a colour, and that in exactly one way. A ribbon is taken out at the moment when its last stripes are the mark for the first time. The end that is kept is just long enough to notice this, so no ribbon with the mark can stay.',
      use: 'For a short mark. It is quick to write, and it also works if several words of the same length are forbidden.',
      views: { before: { type: 'map', label: 'last stripes, and how many ribbons' }, after: { type: 'map', label: 'the same with one stripe more' } },
      *steps({ stripes, colours, mark }) {
        const keep = mark.length - 1, name = (end) => end || 'none'
        let ribbons = new Map([['', 1]])
        const show = (counters, key, tone = {}) => { const pairs = few([...counters].map(([k, v]) => [name(k), v]), key && name(key)), there = new Set(pairs.map(([k]) => k)); return { pairs, tone: Object.fromEntries(Object.entries(tone).map(([t, keys]) => [t, keys.map(name).filter((k) => there.has(k))])) } }
        yield { at: 'begin', say: keep ? `The mark has ${mark.length} stripes. Whether the next stripe completes it depends only on the ${keep === 1 ? 'last one' : `last ${keep}`}. Ribbons with the same end share a counter.` : 'The mark is a single stripe. So nothing of the ribbon has to be kept, one counter is enough.', vars: { stripe: 0 }, before: show(ribbons), after: { pairs: [] } }
        for (let i = 1; i <= stripes; i++) {
          const longer = new Map()
          for (const [end, count] of ribbons) {
            const to = [], out = []
            for (const c of colours) {
              const last = end + c
              if (last === mark) { out.push(c); continue }
              const key = last.length > keep ? last.slice(1) : last
              longer.set(key, ((longer.get(key) ?? 0) + count) % 100000)
              to.push([c, key])
            }
            const they = count === 1 ? 'it' : 'they', who = end ? `${some(count)} ${count === 1 ? 'ends' : 'end'} in “${end}”.` : keep ? 'The ribbon is still empty.' : `There ${count === 1 ? 'is' : 'are'} ${some(count)}.`
            const goes = keep && to.length ? ` ${to.map(([c, key], n) => `${n ? 'with' : 'With'} ${c} ${n ? '' : `${they} ${count === 1 ? 'ends' : 'end'} `}in “${key}”`).join(', ')}.` : to.length ? ` ${to.map(([c]) => c).join(', ')} may follow.` : ''
            yield { at: [...(to.length ? ['move'] : []), ...(out.length ? ['out'] : [])], say: `Stripe ${i}. ${who}${goes}${out.length ? ` With ${out[0]} the mark is complete: out.` : ''}`, vars: { stripe: i, count }, before: show(ribbons, end, { now: [end] }), after: show(longer, to[0]?.[1], { good: to.map(([, key]) => key) }) }
          }
          ribbons = longer
        }
        const sum = [...ribbons.values()].reduce((x, y) => x + y, 0)
        yield { at: 'end', say: `All stripes are there. Which end a ribbon has does not matter any more: ${ribbons.size > 1 && ribbons.size < 9 ? `${[...ribbons.values()].join(' + ')} = ` : ''}${some(sum)}.${rest(sum)}`, vars: { stripe: stripes }, before: show(ribbons, undefined, { good: [...ribbons.keys()] }), after: { pairs: [] } }
        return sum % 100000
      },
      code: {
        python: `
def count_ribbons(stripes, colours, mark):
    keep = len(mark) - 1
    ribbons = {"": 1}                                          #@ begin
    for _ in range(stripes):
        longer = {}
        for end, count in ribbons.items():
            for c in colours:
                last = end + c
                if last == mark:                               #@ out
                    continue
                key = last[1:] if len(last) > keep else last
                longer[key] = (longer.get(key, 0) + count) % 100000   #@ move
        ribbons = longer
    return sum(ribbons.values()) % 100000                      #@ end
`,
        js: `
function countRibbons(stripes, colours, mark) {
  const keep = mark.length - 1;
  let ribbons = new Map([['', 1]]);                            //@ begin
  for (let i = 0; i < stripes; i++) {
    const longer = new Map();
    for (const [end, count] of ribbons) {
      for (const c of colours) {
        const last = end + c;
        if (last === mark) continue;                           //@ out
        const key = last.length > keep ? last.slice(1) : last;
        longer.set(key, ((longer.get(key) ?? 0) + count) % 100000);   //@ move
      }
    }
    ribbons = longer;
  }
  let sum = 0;
  for (const count of ribbons.values()) sum += count;
  return sum % 100000;                                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int countRibbons(int stripes, String colours, String mark) {
    int keep = mark.length() - 1;
    Map<String, Integer> ribbons = new HashMap<>();
    ribbons.put("", 1);                                        //@ begin
    for (int i = 0; i < stripes; i++) {
      Map<String, Integer> longer = new HashMap<>();
      for (Map.Entry<String, Integer> entry : ribbons.entrySet()) {
        for (char c : colours.toCharArray()) {
          String last = entry.getKey() + c;
          if (last.equals(mark)) continue;                     //@ out
          String key = last.length() > keep ? last.substring(1) : last;
          int count = longer.getOrDefault(key, 0) + entry.getValue();
          longer.put(key, count % 100000);                     //@ move
        }
      }
      ribbons = longer;
    }
    long sum = 0;
    for (int count : ribbons.values()) sum += count;
    return (int) (sum % 100000);                               //@ end
  }
}
`,
        cpp: `
#include <string>
#include <unordered_map>
using namespace std;

int countRibbons(int stripes, const string& colours, const string& mark) {
  int keep = (int)mark.size() - 1;
  unordered_map<string, int> ribbons;
  ribbons[""] = 1;                                             //@ begin
  for (int i = 0; i < stripes; i++) {
    unordered_map<string, int> longer;
    for (const auto& [end, count] : ribbons) {
      for (char c : colours) {
        string last = end + c;
        if (last == mark) continue;                            //@ out
        string key = (int)last.size() > keep ? last.substr(1) : last;
        longer[key] = (longer[key] + count) % 100000;          //@ move
      }
    }
    ribbons = longer;
  }
  long long sum = 0;
  for (const auto& [end, count] : ribbons) sum += count;
  return sum % 100000;                                         //@ end
}
`,
      },
    },
    {
      id: 'count-by-how-much-is-there',
      name: 'Count by how much of the mark is there',
      time: 'O(n · m · a + a · m³)', space: 'O(m · a)',
      growth: false,
      cost: 'Each of n stripes moves m counters in a ways: 2.6 million moves for 5,000 stripes, 26 colours and a mark of 20. The rule for the moves is made once before: each of m numbers and a colours tries up to m lengths and compares up to m stripes each time.',
      idea: [
        'With the mark `rbr`, do the ends “rr” and “br” make a difference? No. In both only the last r can be the beginning of a mark. So one number says enough: how many stripes of the mark, counted from its front, stand at the end of the ribbon. If several numbers fit, take the largest.',
        'For each number and each colour work out once which number comes next (the table `after`, and `fit` is the length being tried). The wanted colour adds 1. After a wrong one the number does not have to be 0: the end may still have a shorter beginning of the mark.',
        'Then keep one counter for each number from 0 to m − 1. A new stripe moves every counter to its next numbers, once for each colour. Whatever reaches m has the whole mark and is out. At the end add up all counters.',
      ],
      right: [
        'All copies of the mark that have begun and may still be completed stand at the end of the ribbon. The longest of them tells the shorter ones as well: with the mark `rbrb`, a ribbon that ends in rbr also ends in r. So two ribbons with the same number can go on in exactly the same ways, and one counter for both loses nothing.',
        'Every ribbon has exactly one number, and its next stripe leads to exactly one next number. So each allowed ribbon is counted once.',
      ],
      use: 'Whenever texts are counted by what they contain or must not contain. The number of counters is the length of the word, not the number of possible ends.',
      views: { pair: { type: 'grid', label: 'ribbons as an example' }, counts: { type: 'grid', label: 'ribbons for each number, by stripes' } },
      *steps({ stripes, colours, mark }) {
        const m = mark.length, after = range(0, m).map((k) => [...colours].map((c) => doneOf(mark.slice(0, k) + c, mark)))
        const rows = range(0, stripes + 1).map(() => Array(m + 1).fill('')), top = [...range(0, m).map((k) => `${k} ${mark.slice(0, k)}`.trim()), 'out']
        const table = (tone = {}, arrows = []) => ({ rows: rows.map((r) => [...r]), top, left: range(0, stripes + 1).map(String), tone, arrows })
        const two = twins(colours, mark), k = two?.[2]
        const pair = (tail, tone) => { const list = two ? [two[0] + tail, two[1] + tail] : [mark]; return { rows: list.map((x) => [...x]), tone } }
        const ends = (from, to) => [0, 1].flatMap((r) => range(from, to).map((c) => [r, c]))
        if (two) {
          const n = two[0].length
          yield { at: 'rule', say: `How much of the mark does the end of a ribbon have already? In “${two[0]}” and in “${two[1]}” it is “${mark.slice(0, k)}”, so both get the number ${k}. What stands before it does not matter.`, vars: {}, pair: pair('', { pair: ends(n - k, n), gone: ends(0, n - k) }), counts: table() }
          yield { at: [], say: `If “${mark.slice(k)}” follows, both show the mark. And whatever else follows, it does the same to both. So one counter is enough for the two of them.`, vars: {}, pair: pair(mark.slice(k), { gone: ends(0, n - k), bad: ends(n - k, n - k + m) }), counts: table() }
        } else yield { at: 'rule', say: 'The number of a ribbon says how many stripes of the mark its end already has. Nothing else of the ribbon is needed.', vars: {}, pair: pair('', { bad: range(0, m).map((c) => [0, c]) }), counts: table() }
        // One wrong stripe after which something of the mark is left, and one after which nothing is
        const wrong = range(1, m).flatMap((n) => [...colours].flatMap((c, i) => (c === mark[n] ? [] : [[mark.slice(0, n), c, after[n][i]]])))
        const stays = wrong.find(([, , fit]) => fit), falls = wrong.find(([, , fit]) => !fit)
        const told = [stays && `“${stays[0]}” and then ${stays[1]}: the last ${stays[2] > 1 ? `${stays[2]} stripes begin` : 'stripe begins'} the mark again, so the number is ${stays[2]}.`, falls && `“${falls[0]}” and then ${falls[1]}: no end of it begins the mark, so 0.`]
        const shown = [stays, falls].filter((x, i) => x && `What does a wrong stripe do? ${told.slice(0, i + 1).filter(Boolean).join(' ')}`.length <= 170)
        if (shown.length) yield { at: 'rule', say: `What does a wrong stripe do? ${told.filter((x, i) => shown.includes([stays, falls][i])).join(' ')}`, vars: {}, pair: { rows: shown.map(([front, c]) => [...front, c]), tone: { pair: shown.flatMap(([front, , fit], r) => range(front.length + 1 - fit, front.length + 1).map((c) => [r, c])), gone: shown.flatMap(([front, , fit], r) => range(0, front.length + 1 - fit).map((c) => [r, c])) } }, counts: table() }
        let counts = [1, ...Array(m - 1).fill(0)]
        rows[0] = [...counts, '']
        yield { at: 'begin', say: 'Without any stripe there is one ribbon, the empty one, and it has nothing of the mark. So 1 stands under the number 0.', vars: { stripe: 0 }, counts: table({ good: [[0, 0]] }) }
        for (let i = 1; i <= stripes; i++) {
          const fresh = Array(m).fill(0)
          let out = 0
          for (let j = 0; j < m; j++) {
            if (!counts[j]) continue
            const one = counts[j] === 1, they = one ? 'it' : 'they', to = new Map()
            for (const [c, fit] of after[j].entries()) {
              if (fit < m) fresh[fit] = (fresh[fit] + counts[j]) % 100000
              else out += counts[j]
              to.set(fit, [...(to.get(fit) ?? []), colours[c]])
            }
            const parts = [...to].map(([fit, cs]) => `with ${cs.join(' or ')} ${fit === m ? 'the mark is complete: out' : fit === j ? `${they} ${one ? 'stays' : 'stay'} at ${j}` : `${they} ${fit > j ? (one ? 'gets' : 'get') : one ? 'falls' : 'fall'} ${fit > j ? '' : 'back '}to ${fit}`}`)
            rows[i] = [...fresh, out || '']
            const good = [...to.keys()].filter((fit) => fit < m).map((fit) => [i, fit])
            yield { at: 'move', say: `Stripe ${i}: ${some(counts[j])} ${one ? 'has' : 'have'} the number ${j}. ${`${parts[0][0].toUpperCase()}${parts[0].slice(1)}`}${parts.slice(1).map((x) => `, ${x}`).join('')}.`, vars: { stripe: i }, counts: table({ now: [[i - 1, j]], good, ...(to.has(m) ? { bad: [[i, m]] } : {}) }, [...to.keys()].map((fit) => [[i - 1, j], [i, fit]])) }
          }
          rows[i] = [...fresh, out || '']
          counts = fresh
        }
        const sum = counts.reduce((x, y) => x + y, 0)
        yield { at: 'end', say: `All stripes are woven. Every ribbon still there is allowed: ${m > 1 ? `${counts.join(' + ')} = ` : ''}${sum}.${rest(sum)}`, vars: { stripe: stripes }, counts: table({ good: range(0, m).map((c) => [stripes, c]) }) }
        return sum % 100000
      },
      code: {
        python: `
def count_ribbons(stripes, colours, mark):
    m = len(mark)
    after = [[0] * len(colours) for _ in range(m)]
    for k in range(m):
        for c, colour in enumerate(colours):
            ribbon = mark[:k] + colour
            fit = k + 1
            while not ribbon.endswith(mark[:fit]):
                fit -= 1
            after[k][c] = fit                                  #@ rule

    counts = [1] + [0] * (m - 1)                               #@ begin
    for _ in range(stripes):
        fresh = [0] * m
        for k in range(m):
            for fit in after[k]:
                if fit < m:
                    fresh[fit] = (fresh[fit] + counts[k]) % 100000   #@ move
        counts = fresh
    return sum(counts) % 100000                                #@ end
`,
        js: `
function countRibbons(stripes, colours, mark) {
  const m = mark.length, after = [];
  for (let k = 0; k < m; k++) {
    after.push([]);
    for (const colour of colours) {
      const ribbon = mark.slice(0, k) + colour;
      let fit = k + 1;
      while (!ribbon.endsWith(mark.slice(0, fit))) fit--;
      after[k].push(fit);                                      //@ rule
    }
  }

  let counts = new Array(m).fill(0);
  counts[0] = 1;                                               //@ begin
  for (let i = 0; i < stripes; i++) {
    const fresh = new Array(m).fill(0);
    for (let k = 0; k < m; k++) {
      for (const fit of after[k]) {
        if (fit < m) fresh[fit] = (fresh[fit] + counts[k]) % 100000;   //@ move
      }
    }
    counts = fresh;
  }
  return counts.reduce((sum, count) => sum + count, 0) % 100000;   //@ end
}
`,
        java: `
class Solution {
  static int countRibbons(int stripes, String colours, String mark) {
    int m = mark.length(), a = colours.length();
    int[][] after = new int[m][a];
    for (int k = 0; k < m; k++) {
      for (int c = 0; c < a; c++) {
        String ribbon = mark.substring(0, k) + colours.charAt(c);
        int fit = k + 1;
        while (!ribbon.endsWith(mark.substring(0, fit))) fit--;
        after[k][c] = fit;                                     //@ rule
      }
    }

    int[] counts = new int[m];
    counts[0] = 1;                                             //@ begin
    for (int i = 0; i < stripes; i++) {
      int[] fresh = new int[m];
      for (int k = 0; k < m; k++) {
        for (int fit : after[k]) {
          if (fit < m) fresh[fit] = (fresh[fit] + counts[k]) % 100000;   //@ move
        }
      }
      counts = fresh;
    }
    int sum = 0;
    for (int count : counts) sum += count;
    return sum % 100000;                                       //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int countRibbons(int stripes, const string& colours, const string& mark) {
  int m = mark.size(), a = colours.size();
  vector<vector<int>> after(m, vector<int>(a));
  for (int k = 0; k < m; k++) {
    for (int c = 0; c < a; c++) {
      string ribbon = mark.substr(0, k) + colours[c];
      int fit = k + 1;
      while (ribbon.substr(k + 1 - fit) != mark.substr(0, fit)) fit--;
      after[k][c] = fit;                                       //@ rule
    }
  }

  vector<int> counts(m, 0);
  counts[0] = 1;                                               //@ begin
  for (int i = 0; i < stripes; i++) {
    vector<int> fresh(m, 0);
    for (int k = 0; k < m; k++) {
      for (int fit : after[k]) {
        if (fit < m) fresh[fit] = (fresh[fit] + counts[k]) % 100000;   //@ move
      }
    }
    counts = fresh;
  }
  int sum = 0;
  for (int value : counts) sum += value;
  return sum % 100000;                                         //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Subtracts each place of the mark, also when it is there twice',
      js: `
function countRibbons(stripes, colours, mark) {
  const a = colours.length, room = stripes - mark.length;
  if (room < 0) return a ** stripes % 100000;
  return (a ** stripes - (room + 1) * a ** room) % 100000;
}
`,
    },
    {
      name: 'Goes back to 0 after every stripe that does not fit',
      js: `
function countRibbons(stripes, colours, mark) {
  const m = mark.length;
  let counts = new Array(m).fill(0);
  counts[0] = 1;
  for (let i = 0; i < stripes; i++) {
    const fresh = new Array(m).fill(0);
    for (let k = 0; k < m; k++) {
      for (const colour of colours) {
        const fit = colour === mark[k] ? k + 1 : 0;
        if (fit < m) fresh[fit] = (fresh[fit] + counts[k]) % 100000;
      }
    }
    counts = fresh;
  }
  return counts.reduce((sum, count) => sum + count, 0) % 100000;
}
`,
    },
    {
      name: 'Forbids the mark only at the end of the ribbon',
      js: `
function countRibbons(stripes, colours, mark) {
  const a = colours.length, room = stripes - mark.length;
  let all = 1, marked = room < 0 ? 0 : 1;
  for (let i = 0; i < stripes; i++) all = (all * a) % 100000;
  for (let i = 0; i < room; i++) marked = (marked * a) % 100000;
  return (all - marked + 100000) % 100000;
}
`,
    },
    {
      name: 'Gives the whole number and not its last five digits',
      js: `
function countRibbons(stripes, colours, mark) {
  let ribbons = new Map([['', 1]]);
  for (let i = 0; i < stripes; i++) {
    const longer = new Map();
    for (const [end, count] of ribbons) {
      for (const c of colours) {
        const last = end + c;
        if (last === mark) continue;
        const key = last.length >= mark.length ? last.slice(1) : last;
        longer.set(key, (longer.get(key) ?? 0) + count);
      }
    }
    ribbons = longer;
  }
  let sum = 0;
  for (const count of ribbons.values()) sum += count;
  return sum;
}
`,
    },
  ],
  mistakes: [
    { title: 'Subtracting the mark place by place', text: 'The mark “rr” has 2 places in 3 stripes, and each leaves 2 colours for the third stripe. That gives 8 − 4 = 4. But rrr was subtracted twice, once for each place, so the answer is 5. Counting forbidden ribbons is as hard as counting allowed ones.', wrong: 'Subtracts each place of the mark, also when it is there twice', shows: { stripes: 3, colours: 'rb', mark: 'rr' } },
    { title: 'Beginning from nothing after a wrong stripe', text: 'With the mark “rb” a ribbon ends in r, and another r comes. It is not the wanted b, but it is a new first stripe of the mark. The number stays 1. With 0 the ribbon rrb slips through.', wrong: 'Goes back to 0 after every stripe that does not fit', shows: { stripes: 3, colours: 'rb', mark: 'rb' } },
    { title: 'Letting ribbons with the mark come back', text: 'Once the mark is in a ribbon, no later stripe can take it out. So these ribbons must not go on in any counter. If only the finished end is looked at, rbr would count as a ribbon without “rb”.', wrong: 'Forbids the mark only at the end of the ribbon', shows: { stripes: 3, colours: 'rb', mark: 'rb' } },
    { title: 'Waiting too long with the remainder', text: 'With two colours the number of ribbons outgrows 32 bits after about 32 stripes and 64 bits after about 64. Take the remainder after every sum. The counters then never get above 99,999, and the last five digits stay right.' },
  ],
  questions: [
    { q: 'Why do more ribbons avoid “rr” than “rb”?', a: 'On average both stand in the ribbons equally often. But copies of “rr” like to stand together: rrrr has three of them. So they are spread over fewer ribbons, and more ribbons stay free. The better a word overlaps itself, the more texts avoid it.' },
    { q: 'What if the ribbon has billions of stripes?', a: 'Every stripe does the same with the counters. That can be written as a table with m rows and m columns, and tables for 1, 2, 4, 8 and more stripes come from each other by multiplying. Then about m³ · log n steps are enough. The page about a very long staircase shows how.' },
    { q: 'How do I forbid several words at once?', a: 'Take one counter for each beginning of any of the words. The beginnings form a tree of letters, and after a wrong letter you go to the longest beginning that still fits. A counter that has a complete word at its end is out.' },
    { q: 'How likely is it that a random text contains a word?', a: 'Divide the number of texts without it by the number of all texts and subtract that from 1. It is easier to put chances into the counters instead of numbers: begin with 1 and divide by the number of letters at each step.' },
    { q: 'Do I need the largest number, or is any fitting one enough?', a: 'It has to be the longest beginning of the mark. With `rbrb` and a ribbon that ends in rbr, 3 stripes fit, but 1 fits too. Whoever keeps the 1 does not notice that the next b completes the mark.' },
  ],
  related: ['table-that-never-looks-back', 'how-often-does-a-word-occur', 'a-very-long-staircase', 'numbers-without-two-ones-side-by-side', 'spot-a-word-in-a-stream'],
}
