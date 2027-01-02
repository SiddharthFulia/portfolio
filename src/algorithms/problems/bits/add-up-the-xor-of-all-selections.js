const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const NAMES = ['A', 'B', 'C', 'D']
const DIVISOR = 1000000007
const widthOf = (levers) => Math.max(3, Math.max(...levers).toString(2).length)
const bitsOf = (x, width) => [...x.toString(2).padStart(width, '0')].map(Number)
const worthOf = (width) => range(0, width).map((c) => 2 ** (width - 1 - c))
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const many = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
const nozzles = (x, width) => { const on = bitsOf(x, width).flatMap((b, c) => (b ? [2 ** (width - 1 - c)] : [])); return on.length > 4 ? `${on.length} nozzles` : `the nozzle${on.length > 1 ? 's' : ''} ${listed(on)}` }
const count = (x) => x.toString(2).split('1').length - 1
const row = (r, width) => range(0, width).map((c) => [r, c])
const rowNames = (levers) => levers.map((x, i) => `${NAMES[i]} ${x}`)
// All settings of some levers, each as the list of those that are down
const settings = (list) => list.reduceRight((rest, i) => [...rest, ...rest.map((s) => [i, ...s])], [[]])
const called = (down) => (down.length ? down.map((i) => NAMES[i]).join(' ') : 'none')

export default {
  rank: 801,
  title: 'Add up the XOR of all selections',
  also: ['sum of all subset xor totals', 'sum of xor of all subsets', 'xor sum over all subsets'],
  level: 'medium',
  tags: ['bit tricks', 'combinations', 'counting', 'remainders'],
  topics: [],
  about: 'Take the XOR of every possible selection from a list and add up all the results, without making a single selection.',

  task: [
    'The nozzles of a fountain let out 1, 2, 4, 8 and so on litres a minute. They are worked by levers. When a lever is pushed down, each nozzle of its group changes: an open one shuts and a shut one opens. `levers` holds one number for each lever, the sum of the nozzles it switches: 9 is 8 + 1.',
    'At first all levers are up and all nozzles are shut. Now every setting is tried for one minute: each lever up or down, in every combination, also with all of them up. How many litres flow in all?',
    'In numbers: take the XOR, written `^`, of every selection from the list, and add up the results. The sum gets very large, so return the remainder after dividing it by 1,000,000,007.',
  ],
  call: {
    name: 'allLitres',
    takes: { levers: { type: 'int[]', label: 'What each lever switches', min: 0, max: 1000000, least: 1, upTo: 100000, most: 4 } },
    gives: 'int',
  },
  examples: [
    { in: { levers: [9, 13, 8] }, out: 52, why: 'Three levers have 8 settings. In the order none, C, B, B and C, A, A and C, A and B, all: 0 + 8 + 13 + 5 + 9 + 1 + 4 + 12.' },
    { in: { levers: [6, 6] }, out: 12, why: 'One lever alone gives 6 litres, and that happens twice. With both down the nozzles are opened and shut again, so nothing flows.' },
    { in: { levers: [4, 1] }, out: 10, why: '0 + 4 + 1 + 5. The two levers have no nozzle in common, so with both down it is just their sum.' },
    { in: { levers: [5] }, out: 5, why: 'There are only two settings: nothing flows with the lever up, 5 litres with the lever down.' },
  ],
  limits: [
    { is: '1 to 100,000 levers', so: 'Every further lever doubles the number of settings. With 40 levers there are already more than a trillion.' },
    { is: 'Numbers from 0 to 1,000,000', so: 'These are at most 20 nozzles, the largest one lets out 524,288 litres a minute.' },
  ],
  hints: [
    'Follow a single nozzle through all settings. In how many of them is it open? Try it with two or three levers on paper.',
    'Take a lever that switches this nozzle. What happens to the nozzle when you change nothing but this one lever?',
    'So the settings go together in pairs. How often is the nozzle open in one pair, and how many pairs are there?',
  ],
  asks: {
    views: { fountain: { type: 'grid', label: 'one column for each nozzle' } },
    *steps({ levers }) {
      const draw = (say, flow, tone) => ({ say, fountain: { rows: [...levers.map((x) => bitsOf(x, 4)), flow === null ? Array(4).fill('') : bitsOf(flow, 4)], top: worthOf(4), left: [...rowNames(levers), 'open'], tone } })
      yield draw('Three levers and four nozzles. A 1 means that this lever switches this nozzle. Lever A has the number 9, so it switches 8 and 1.', null, { now: row(0, 4) })
      yield draw('All levers up is a setting too. No nozzle is open, and in this minute 0 litres flow.', 0, { now: row(3, 4) })
      yield draw('Push down A alone. The nozzles 8 and 1 open, and 9 litres flow.', 9, { now: [[0, 0], [0, 3]], good: [[3, 0], [3, 3]] })
      yield draw('Now A and B are down. B switches 8 and 1 as well, so they are shut again. Only 4 is open: 4 litres, not 9 + 13.', 4, { bad: [[0, 0], [0, 3], [1, 0], [1, 3], [3, 0], [3, 3]], good: [[1, 1], [3, 1]] })
      yield draw('Three levers have 2 · 2 · 2 = 8 settings, and each one runs for a minute. Together that makes 52 litres, so return 52.', null, {})
    },
  },
  hidden: [
    { name: 'Levers that switch nothing', in: { levers: [0, 0] }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'Each lever has its own nozzle', in: { levers: [1, 2, 4, 8] }, breaks: 'Code that takes only levers that stand side by side.', catches: ['Takes only levers that stand side by side'] },
    { name: 'Three equal levers', in: { levers: [7, 7, 7] }, breaks: 'Code that adds the levers up instead of switching.', catches: ['Adds the levers up instead of switching'] },
    { name: 'Four equal levers', in: { levers: [3, 3, 3, 3] }, breaks: 'Code that counts only nozzles that are open when all levers are down.', catches: ['Adds the levers up instead of switching', 'Counts only nozzles that are open when all levers are down', 'Takes only levers that stand side by side'] },
    { name: 'All levers down opens nothing', in: { levers: [1, 2, 3] }, breaks: 'Code that counts only nozzles that are open when all levers are down, or that takes only levers that stand side by side.', catches: ['Adds the levers up instead of switching', 'Counts only nozzles that are open when all levers are down', 'Takes only levers that stand side by side'] },
    { name: 'One lever that switches nothing', in: { levers: [0, 6, 2] }, breaks: 'Code that adds the levers up instead of switching, or that counts only nozzles that are open when all levers are down.', catches: ['Adds the levers up instead of switching', 'Counts only nozzles that are open when all levers are down', 'Takes only levers that stand side by side'] },
    { name: 'Just past the divisor', in: { levers: Array(11).fill(1000000) }, breaks: 'Code that forgets the remainder.', catches: ['Adds the levers up instead of switching', 'Takes only levers that stand side by side', 'Forgets the remainder'] },
    { name: 'Twelve levers, many litres', in: { levers: [524288, 1, 1000000, 999999, 77, 4096, 262144, 5, 0, 31, 800000, 12] }, breaks: 'Code that forgets the remainder, or that takes only levers that stand side by side.', catches: ['Adds the levers up instead of switching', 'Counts only nozzles that are open when all levers are down', 'Takes only levers that stand side by side', 'Forgets the remainder'] },
    { name: 'Fourteen levers on the largest nozzle', in: { levers: Array(14).fill(524288) }, breaks: 'Code that forgets the remainder, or that adds the levers up instead of switching.', catches: ['Adds the levers up instead of switching', 'Counts only nozzles that are open when all levers are down', 'Takes only levers that stand side by side', 'Forgets the remainder'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Ways that are right but too slow. “Try every setting of the levers” runs out of time here.', catches: ['every-setting', 'Adds the levers up instead of switching', 'Counts only nozzles that are open when all levers are down', 'Forgets the remainder'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Try every setting of the levers” runs out of time here.', catches: ['every-setting', 'Adds the levers up instead of switching', 'Counts only nozzles that are open when all levers are down', 'Forgets the remainder'] },
  ],
  random: (r, n) => ({ levers: r.ints(n ?? r.int(1, 4), 0, n ? 1000000 : r.pick([7, 15, 15])) }),
  worst: (n) => ({ levers: range(0, n).map((i) => (i * 7919) % 1000001) }),

  approaches: [
    {
      id: 'every-setting',
      name: 'Try every setting of the levers',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'Each lever doubles the number of settings. 20 levers have about a million of them, and 40 levers have about a million times as many.',
      idea: [
        'Go through the levers one after the other, and let each of them be up in one half of the tries and down in the other half. `flow` is what comes out of the fountain so far. A lever that is up changes nothing. A lever that is down switches its nozzles, and that is `flow ^ levers[i]`. `^`, called XOR, turns exactly these places round: a 1 becomes 0, and a 0 becomes 1.',
        '`rest(i, flow)` gives the litres of all settings in which the levers before number `i` stand as they do now. It adds two parts: `up` are the litres with lever `i` up, `down` those with this lever down. When no lever is left, the setting is complete and runs for its minute.',
      ],
      right: 'For each lever both positions are followed to the end. So every combination comes up exactly once. `^` gives a 1 where exactly one of two numbers has a 1, and that is what a lever does: it opens what is shut and shuts what is open.',
      use: 'For up to about 20 levers, and to see the pattern that the other two ways use.',
      views: { tried: { type: 'grid', label: 'levers that are down, and nozzles open' } },
      *steps({ levers }) {
        const width = widthOf(levers), n = levers.length, all = settings(range(0, n)), high = Math.min(all.length, 8), minutes = Array(width).fill(0), worth = worthOf(width)
        let total = 0
        const flows = all.map((down) => down.reduce((f, i) => f ^ levers[i], 0))
        const draw = (at, say, upTo, tone = {}) => {
          const from = Math.max(0, upTo - high + 1), shown = range(from, from + high)
          return { at, say, vars: { total }, tried: { rows: [...shown.map((k) => (k <= upTo ? [...bitsOf(flows[k], width), flows[k]] : Array(width + 1).fill(''))), [...minutes, total]], top: [...worth, 'litres'], left: [...shown.map((k) => (k <= upTo ? called(all[k]) : '')), 'min'], tone: { good: shown.flatMap((k, r) => (k <= upTo ? bitsOf(flows[k], width).flatMap((b, c) => (b ? [[r, c]] : [])) : [])), ...tone } } }
        }
        yield draw('begin', `${many(n, 'lever')} can stand in ${all.length} ways. Try each of them for a minute. The last row counts the minutes in which a nozzle is open.`, -1)
        const firstTwo = all.findIndex((down) => down.length === 2 && levers[down[0]] & levers[down[1]])
        for (const [k, down] of all.entries()) {
          total += flows[k]
          bitsOf(flows[k], width).forEach((b, c) => { minutes[c] += b })
          const who = down.length === n && n > 1 ? 'All levers are down' : down.length > 1 ? `${listed(down.map((i) => NAMES[i]))} are down` : down.length ? `${n > 1 ? 'Only ' : ''}${NAMES[down[0]]} is down` : n > 1 ? 'All levers are up' : 'The lever is up'
          const sum = down.length > 1 ? `${k === firstTwo ? '. A nozzle that both switch is shut again' : ''}: ${down.map((i) => levers[i]).join(' ^ ')} is ${flows[k]}` : ''
          yield draw(down.length ? ['down', 'run'] : 'run', `${who}${sum}. ${flows[k] ? `${many(flows[k], 'litre')} flow${flows[k] === 1 ? 's' : ''}` : 'Nothing flows'} in this minute, that makes ${total} so far.`, k, { now: [[Math.min(k, high - 1), width]] })
        }
        const open = worth.filter((_, c) => minutes[c])
        yield draw('done', `The answer is ${total}. ${open.length ? `Look at the last row: every nozzle that was ever open was open for ${many(all.length / 2, 'minute')}, exactly half of the time.` : 'No lever switches a nozzle.'}`, all.length - 1, { now: worth.flatMap((_, c) => (minutes[c] ? [[high, c]] : [])) })
        return total % DIVISOR
      },
      code: {
        python: `
def all_litres(levers):
    def rest(i, flow):
        if i == len(levers):
            return flow                       #@ run
        up = rest(i + 1, flow)
        down = rest(i + 1, flow ^ levers[i])  #@ down
        return up + down

    return rest(0, 0) % 1000000007            #@ begin done
`,
        js: `
function allLitres(levers) {
  const rest = (i, flow) => {
    if (i === levers.length) return flow;     //@ run
    const up = rest(i + 1, flow);
    const down = rest(i + 1, flow ^ levers[i]);   //@ down
    return up + down;
  };
  return rest(0, 0) % 1000000007;             //@ begin done
}
`,
        java: `
class Solution {
  static long rest(int[] levers, int i, int flow) {
    if (i == levers.length) return flow;      //@ run
    long up = rest(levers, i + 1, flow);
    long down = rest(levers, i + 1, flow ^ levers[i]);   //@ down
    return up + down;
  }

  static int allLitres(int[] levers) {
    return (int) (rest(levers, 0, 0) % 1000000007);   //@ begin done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long rest(const vector<int>& levers, size_t i, int flow) {
  if (i == levers.size()) return flow;        //@ run
  long long up = rest(levers, i + 1, flow);
  long long down = rest(levers, i + 1, flow ^ levers[i]);   //@ down
  return up + down;
}

int allLitres(const vector<int>& levers) {
  return rest(levers, 0, 0) % 1000000007;     //@ begin done
}
`,
      },
    },
    {
      id: 'shut-and-open',
      name: 'Count the settings with a nozzle shut and open',
      time: 'O(n · b)', space: 'O(1)', growth: false,
      cost: 'b is the number of nozzles, 20 here. For each of them there is one walk through the levers. For 100,000 levers that makes 2 million steps.',
      idea: [
        'Do not ask what flows in one setting. Ask for one nozzle in how many settings it is open. For this, two numbers are enough: `shut` and `opened` count the settings of the levers so far with this nozzle shut and with it open.',
        'A new lever doubles all settings. Up, it leaves everything as it was. Down, it swaps the two sides if it switches this nozzle: each side then gets the other one added. If it does not switch it, each side just doubles. `lever & nozzle` is 0 exactly when the lever does not switch this nozzle.',
        '`1 << place` is the worth of a nozzle, a 1 with `place` zeros behind it. The settings with it open, times its litres, go into `total`. All counts are kept as remainders by `DIVISOR`, the 1,000,000,007 of the task. That changes nothing in the remainder of the sum.',
      ],
      right: 'Every setting of the levers so far is counted in `shut` or in `opened`, and each new lever extends each of them in its two ways. The nozzles do not influence each other. So minutes open times litres a minute, added up over all nozzles, is all the water.',
      use: 'When you want to know more than the sum, or when the rule for a lever is less simple than on and off. Keeping one number for each state and carrying them along is a method for many counting questions.',
      views: { counts: { type: 'grid', label: 'settings with this nozzle shut, and open' }, fountain: { type: 'grid', label: 'what each lever switches' } },
      *steps({ levers }) {
        const width = widthOf(levers), worth = worthOf(width), n = levers.length, all = 2 ** n, bits = levers.map((x) => bitsOf(x, width)), minutes = Array(width).fill('')
        let total = 0
        const draw = (at, say, c, table, seen, tone = {}) => ({
          at, say, vars: { total },
          counts: { rows: range(0, n + 1).map((r) => (r < seen ? table[r] : ['', ''])), top: ['shut', 'open'], left: ['start', ...rowNames(levers)], tone: { now: seen ? [[seen - 1, 0], [seen - 1, 1]] : [], ...tone } },
          fountain: { rows: [...bits, [...minutes]], top: worth, left: [...rowNames(levers), 'min'], tone: c < 0 ? {} : { now: bits.flatMap((b, r) => (b[c] && r < seen - 1 ? [[r, c]] : [])), good: minutes[c] === '' ? [] : [[n, c]] } },
        })
        yield draw('begin', `Take one nozzle after the other, from the largest. Count the settings in which it is shut, and those in which it is open.`, -1, [], 0)
        for (const [c, nozzle] of worth.entries()) {
          const table = [[1, 0]]
          for (const b of bits) { const [shut, open] = table.at(-1); table.push(b[c] ? [shut + open, shut + open] : [2 * shut, 2 * open]) }
          const first = bits.findIndex((b) => b[c]), open = table[n][1]
          if (!c) {
            yield draw('start', `Nozzle ${nozzle}. As long as no lever is looked at there is just one setting: nothing is pushed, and the nozzle is shut.`, c, table, 1)
            for (const [i, b] of bits.entries()) {
              const [s, o] = table[i], [t, p] = table[i + 1]
              yield draw(b[c] ? 'switch' : 'leave', b[c] ? (i === first ? `${NAMES[i]} switches it. With ${NAMES[i]} up the counts stay ${s} and ${o}. With ${NAMES[i]} down they change sides, ${o} and ${s}. Together: ${t} and ${p}.` : `${NAMES[i]} switches it too. Up ${s} and ${o}, down the same with the sides changed. Together: ${t} and ${p}.`) : `${NAMES[i]} does not switch it. The settings double, and each side just counts twice: ${t} shut and ${p} open.`, c, table, i + 2)
            }
          }
          total += open * nozzle
          minutes[c] = open
          const how = first < 0 ? `no lever switches it. It is shut in all ${all} settings and adds nothing.` : `it is open in ${many(open, 'setting')} of ${all}. ${open} · ${nozzle} = ${many(open * nozzle, 'litre')}, that makes ${total} so far.`
          const before = first > 0 ? `${listed(NAMES.slice(0, first))} ${first > 1 ? 'do' : 'does'} not switch it, so 1 and 0 double to ${2 ** first} and 0. ` : ''
          const say = first < 0 || n === 1 ? `Nozzle ${nozzle}: ${how}`
            : c ? `Nozzle ${nozzle}: ${before}${NAMES[first]} makes both sides ${2 ** Math.max(first, 0)}${first < n - 1 ? `, and from then on they double: ${open} and ${open}` : ''}. ${open} · ${nozzle} = ${many(open * nozzle, 'litre')}, ${total} so far.`
              : `Nozzle ${nozzle} is open in ${open} of the settings, so for ${many(open, 'minute')}: note it in the row “min”. ${many(open, 'minute')} · ${many(nozzle, 'litre')} = ${many(open * nozzle, 'litre')}, that makes ${total} so far.`
          yield draw('add', say, c, table, n + 1, { now: [], good: [[n, 1]] })
        }
        yield { at: 'done', say: `All nozzles are counted. The answer is ${total}.`, vars: { total } }
        return total % DIVISOR
      },
      code: {
        python: `
DIVISOR = 1000000007

def all_litres(levers):
    total = 0                                 #@ begin
    for place in range(19, -1, -1):
        nozzle = 1 << place
        shut, opened = 1, 0                   #@ start
        for lever in levers:
            if lever & nozzle:
                shut = opened = (shut + opened) % DIVISOR   #@ switch
            else:
                shut = 2 * shut % DIVISOR     #@ leave
                opened = 2 * opened % DIVISOR   #@ leave
        total = (total + opened * nozzle) % DIVISOR   #@ add
    return total                              #@ done
`,
        js: `
const DIVISOR = 1000000007;

function allLitres(levers) {
  let total = 0;                              //@ begin
  for (let place = 19; place >= 0; place--) {
    const nozzle = 1 << place;
    let shut = 1, opened = 0;                 //@ start
    for (const lever of levers) {
      if (lever & nozzle) {
        shut = opened = (shut + opened) % DIVISOR;   //@ switch
      } else {
        shut = (2 * shut) % DIVISOR;          //@ leave
        opened = (2 * opened) % DIVISOR;      //@ leave
      }
    }
    total = (total + opened * nozzle) % DIVISOR;   //@ add
  }
  return total;                               //@ done
}
`,
        java: `
class Solution {
  static final long DIVISOR = 1000000007;

  static int allLitres(int[] levers) {
    long total = 0;                           //@ begin
    for (int place = 19; place >= 0; place--) {
      int nozzle = 1 << place;
      long shut = 1, opened = 0;              //@ start
      for (int lever : levers) {
        if ((lever & nozzle) != 0) {
          shut = opened = (shut + opened) % DIVISOR;   //@ switch
        } else {
          shut = 2 * shut % DIVISOR;          //@ leave
          opened = 2 * opened % DIVISOR;      //@ leave
        }
      }
      total = (total + opened * nozzle) % DIVISOR;   //@ add
    }
    return (int) total;                       //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

const long long DIVISOR = 1000000007;

int allLitres(const vector<int>& levers) {
  long long total = 0;                        //@ begin
  for (int place = 19; place >= 0; place--) {
    int nozzle = 1 << place;
    long long shut = 1, opened = 0;           //@ start
    for (int lever : levers) {
      if (lever & nozzle) {
        shut = opened = (shut + opened) % DIVISOR;   //@ switch
      } else {
        shut = 2 * shut % DIVISOR;            //@ leave
        opened = 2 * opened % DIVISOR;        //@ leave
      }
    }
    total = (total + opened * nozzle) % DIVISOR;   //@ add
  }
  return total;                               //@ done
}
`,
      },
    },
    {
      id: 'half-of-the-time',
      name: 'Put the settings in pairs',
      time: 'O(n)', space: 'O(1)',
      cost: 'One step for each lever to note its nozzles, and one more to double the sum.',
      idea: [
        'Take a nozzle and one lever that switches it. Put the settings in pairs: two belong together when they differ only in this lever. Moving the lever turns the nozzle round, so in each pair it is open exactly once.',
        'So this nozzle is open in half of all settings, no matter how many other levers switch it too. A nozzle that no lever switches is never open.',
        'That leaves one question for each nozzle: does any lever switch it? `used | lever` answers it for all nozzles at once. `|`, called OR, has a 1 where at least one of the two numbers has a 1.',
        'With one lever there are two settings, and half of them is 1 minute. Each further lever doubles the minutes. So `total`, the litres in all, begins with `used` and is doubled once for every lever but one.',
      ],
      right: 'Every setting belongs to exactly one pair: the partner is found by moving the one lever, and moving it again leads back. The other levers stand the same in both settings of a pair, so they do not matter. That is why each used nozzle runs for exactly half of the minutes. All used nozzles together let out `used` litres a minute, so the sum is `used` times half the number of settings.',
      use: 'As the usual answer. It is a few lines long and needs no table. The same pairs show at once that the average of all XOR results is half of the OR of the list.',
      views: { pairs: { type: 'grid', label: 'levers that are down, above and on the left' }, fountain: { type: 'grid', label: 'what each lever switches' } },
      *steps({ levers }) {
        const width = widthOf(levers), worth = worthOf(width), n = levers.length, bits = levers.map((x) => bitsOf(x, width)), half = 2 ** (n - 1)
        let used = 0, total
        const pairsOf = (lever, c) => { const others = settings(range(0, n).filter((i) => i !== lever)); return { left: others.map(called), rows: others.map((s) => { const on = s.reduce((x, i) => x ^ bits[i][c], 0); return [on, on ^ bits[lever][c]] }) } }
        const words = (rows) => rows.map((r) => r.map((x) => (x ? 'open' : 'shut')))
        const blank = () => ({ rows: Array.from({ length: half }, () => ['', '']), top: ['none', NAMES[0]], left: settings(range(1, n)).map(called), tone: {} })
        const fountain = (tone) => ({ rows: [...bits, bitsOf(used, width)], top: worth, left: [...rowNames(levers), 'used'], tone })
        const show = () => (total === undefined ? { used } : { used, total })
        yield { at: 'begin', say: `First find out which nozzles are switched by any lever at all. They are noted in the row “used”. So far there are none.`, vars: show(), pairs: blank(), fountain: fountain({}) }
        for (const [i, lever] of levers.entries()) {
          const fresh = lever & ~used
          used |= lever
          yield { at: 'note', say: lever ? `Lever ${NAMES[i]} switches ${nozzles(lever, width)}. ${fresh === lever ? `Note ${count(lever) > 1 ? 'them' : 'it'}.` : fresh ? `Of these only ${count(fresh) > 4 ? `${count(fresh)} are` : `${listed(worth.filter((w) => fresh & w))} ${count(fresh) > 1 ? 'are' : 'is'}`} new.` : `${count(lever) > 1 ? 'They are' : 'It is'} noted already.`}` : `Lever ${NAMES[i]} switches nothing at all.`, vars: show(), fountain: fountain({ now: bitsOf(lever, width).flatMap((b, c) => (b ? [[i, c]] : [])), good: bitsOf(used, width).flatMap((b, c) => (b ? [[n, c]] : [])) }) }
        }
        let told = false
        for (const [c, nozzle] of worth.entries()) {
          const who = range(0, n).filter((i) => bits[i][c]), lever = who[0] ?? 0, name = NAMES[lever], { left, rows } = pairsOf(lever, c)
          const say = !who.length
            ? `Nozzle ${nozzle} is switched by no lever. It is shut in every setting, so it adds nothing.`
            : !told
              ? `Nozzle ${nozzle}: lever ${name} switches it. The settings of a row differ only in ${name}, so in one of them the nozzle is open and in the other one shut.${who.length > 1 ? ` ${listed(who.slice(1).map((i) => NAMES[i]))} ${who.length > 2 ? 'do' : 'does'} not matter.` : ''}`
              : `Nozzle ${nozzle}: ${who.length > 1 ? `${listed(who.map((i) => NAMES[i]))} switch it. Make the pairs with ${name}` : `only ${name} switches it, so make the pairs with ${name}`}. In each row it is open once: in ${half} of ${2 * half} settings.`
          if (who.length) told = true
          yield { at: [], say, vars: show(), pairs: { rows: words(rows), top: ['none', name], left, tone: { good: rows.flatMap((r, k) => r.flatMap((x, j) => (x ? [[k, j]] : []))) } }, fountain: fountain({ now: who.map((i) => [i, c]), good: used & nozzle ? [[n, c]] : [] }) }
        }
        total = used
        const done = fountain({ good: bitsOf(used, width).flatMap((b, c) => (b ? [[n, c]] : [])) })
        yield { at: 'one', say: used ? `${count(used) === 1 ? `The used nozzle is open in half of all settings and lets out ${many(used, 'litre')} a minute.` : `Each used nozzle is open in half of all settings. Together they let out ${count(used) < 5 ? `${worth.filter((w) => used & w).join(' + ')} = ` : ''}${used} litres a minute.`} One lever has 2 settings, half of that is 1 minute: ${many(used, 'litre')}.` : 'No nozzle is used at all, so nothing ever flows.', vars: show(), fountain: done }
        for (let i = 1; i < n; i++) {
          total *= 2
          yield { at: 'double', say: `${i === 1 ? 'A second' : i === 2 ? 'A third' : 'A fourth'} lever doubles the settings to ${2 ** (i + 1)}. Half of them are ${2 ** i} minutes: ${2 ** i} · ${used} = ${many(total, 'litre')}.`, vars: show() }
        }
        yield { at: 'done', say: `All levers are counted. The answer is ${total}.`, vars: show() }
        return total % DIVISOR
      },
      code: {
        python: `
def all_litres(levers):
    used = 0                                  #@ begin
    for lever in levers:
        used |= lever                         #@ note
    total = used                              #@ one
    for _ in range(len(levers) - 1):
        total = total * 2 % 1000000007        #@ double
    return total                              #@ done
`,
        js: `
function allLitres(levers) {
  let used = 0;                               //@ begin
  for (const lever of levers) {
    used |= lever;                            //@ note
  }
  let total = used;                           //@ one
  for (let i = 1; i < levers.length; i++) {
    total = (total * 2) % 1000000007;         //@ double
  }
  return total;                               //@ done
}
`,
        java: `
class Solution {
  static int allLitres(int[] levers) {
    int used = 0;                             //@ begin
    for (int lever : levers) {
      used |= lever;                          //@ note
    }
    long total = used;                        //@ one
    for (int i = 1; i < levers.length; i++) {
      total = total * 2 % 1000000007;         //@ double
    }
    return (int) total;                       //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int allLitres(const vector<int>& levers) {
  int used = 0;                               //@ begin
  for (int lever : levers) {
    used |= lever;                            //@ note
  }
  long long total = used;                     //@ one
  for (size_t i = 1; i < levers.size(); i++) {
    total = total * 2 % 1000000007;           //@ double
  }
  return total;                               //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Adds the levers up instead of switching',
      js: `
function allLitres(levers) {
  let total = levers.reduce((a, b) => a + b, 0);
  for (let i = 1; i < levers.length; i++) total = (total * 2) % 1000000007;
  return total % 1000000007;
}
`,
    },
    {
      name: 'Counts only nozzles that are open when all levers are down',
      js: `
function allLitres(levers) {
  let total = levers.reduce((a, b) => a ^ b, 0);
  for (let i = 1; i < levers.length; i++) total = (total * 2) % 1000000007;
  return total;
}
`,
    },
    {
      name: 'Takes only levers that stand side by side',
      js: `
function allLitres(levers) {
  let total = 0;
  for (let i = 0; i < levers.length; i++) {
    let flow = 0;
    for (let j = i; j < levers.length; j++) { flow ^= levers[j]; total += flow; }
  }
  return total % 1000000007;
}
`,
    },
    {
      name: 'Forgets the remainder',
      js: `
function allLitres(levers) {
  let total = levers.reduce((a, b) => a | b, 0);
  for (let i = 1; i < levers.length; i++) total *= 2;
  return total;
}
`,
    },
  ],
  mistakes: [
    { title: 'Adding what the levers do', text: 'Two levers on the same nozzle do not open it twice, the second one shuts it again. With 6 and 6 nothing flows when both are down, not 12 litres.', wrong: 'Adds the levers up instead of switching', shows: { levers: [6, 6] } },
    { title: 'Looking only at the setting with all levers down', text: 'The levers 1, 2 and 3 cancel out when all of them are down. But that is one setting of eight. Nozzle 1 is open in four of the others, and so is nozzle 2. That makes 4 + 8 = 12 litres.', wrong: 'Counts only nozzles that are open when all levers are down', shows: { levers: [1, 2, 3] } },
    { title: 'Taking stretches instead of selections', text: 'A selection may leave out levers in the middle. With three levers the first and the third can be down while the second is up.', wrong: 'Takes only levers that stand side by side', shows: { levers: [1, 1, 2] } },
    { title: 'Taking the remainder only at the end', text: 'Every lever doubles the sum. From 45 levers on it can be too large for a signed number of 64 bits, and with 100,000 of them it can have more than 30,000 digits. Take the remainder after each doubling. The result is the same, because only multiples of the divisor are left out.' },
  ],
  questions: [
    { q: 'Does the empty selection change anything?', a: 'No. With all levers up nothing flows, so it adds 0. The sum is the same with it and without it. But it has to be counted when you work with half of all settings.' },
    { q: 'What is the average XOR of all selections?', a: 'Half of the OR of the list. For 9, 13 and 8 the OR is 13, and 52 litres in 8 minutes are 6.5 a minute. That holds for every list, also for one with a single number.' },
    { q: 'Why does it not matter how many levers switch a nozzle?', a: 'Because a single one is enough to make the pairs. The other levers stand the same in both settings of a pair. They decide in which of the two the nozzle is open, but not that it is open in exactly one.' },
    { q: 'How do I get the sum of the OR of all selections?', a: 'A place is 0 in the OR only when none of the numbers with a 1 there is taken. If k of the n numbers have it, only the selections from the other n − k numbers have a 0 there, and in all others the place counts. So here it does matter how many there are.' },
    { q: 'Can the doubling be done faster?', a: 'Yes, by squaring: 2 to the power of 99,999 takes about 17 rounds that way. It saves little here, since every lever has to be read once anyway.' },
  ],
  related: ['largest-xor-of-a-selection', 'xor-of-one-to-n', 'bit-differences-over-all-pairs', 'all-selections-of-a-list'],
}
