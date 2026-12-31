const P = 99991
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const power = (a, e) => { let out = 1, x = a % P; for (; e > 0; e = Math.floor(e / 2)) { if (e % 2) out = (out * x) % P; x = (x * x) % P } return out }
const said = (n) => n.toLocaleString('en-US')
const buns = (n) => `${n} ${n === 1 ? 'bun' : 'buns'}`
const NAMES = ['Ann', 'Ben', 'Cem', 'Dia', 'Eli']
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
// [2, 1, 1] as a row of buns and dividers: o o | o | o
const rowOf = (shares) => shares.flatMap((n, i) => [...(i ? ['|'] : []), ...range(0, n).map(() => 'o')])
const bars = (cells) => cells.flatMap((c, i) => (c === '|' ? [i] : []))

export default {
  rank: 751,
  title: 'Share equal things among people',
  known: ['stars and bars'],
  also: ['combinations with repetition', 'balls into boxes', 'distribute n identical objects', 'number of non-negative integer solutions'],
  level: 'medium',
  tags: ['combinations', 'counting', 'dynamic programming', 'remainders'],
  topics: [],
  about: 'In how many ways can n equal things be shared among k people, when some of them may get nothing?',

  task: [
    'A bakery closes for the night, and some buns are left. They are all alike. Everybody who works there may take some home, and in the end all `buns` buns are shared among the `people`. It can happen that somebody gets nothing.',
    'Two ways to share are different when at least one person gets another number of buns. Return how many different ways there are. The count soon has thousands of digits, so return only the rest it leaves when it is divided by the prime number 99,991.',
  ],
  call: {
    name: 'waysToShare',
    takes: {
      buns: { type: 'int', label: 'Buns', min: 0, max: 30000, most: 5 },
      people: { type: 'int', label: 'People', min: 1, max: 30000, most: 5 },
    },
    gives: 'int',
  },
  examples: [
    { in: { buns: 4, people: 3 }, out: 15, why: 'The first person can take 0, 1, 2, 3 or 4 buns. Then 5, 4, 3, 2 or 1 ways are left for the other two, and that makes 15.' },
    { in: { buns: 2, people: 5 }, out: 15, why: 'Both buns for one person: 5 ways. One each for two of the five: 5 · 4 / 2 = 10 ways.' },
    { in: { buns: 5, people: 2 }, out: 6, why: 'The first one takes 0 to 5 buns, and the second one always gets what is left.' },
    { in: { buns: 0, people: 4 }, out: 1, why: 'Nobody gets anything. That is one way, not none.' },
  ],
  limits: [
    { is: '0 to 30,000 buns and 1 to 30,000 people', so: 'A table with a row for each person and a column for each bun would have 900 million places.' },
    { is: 'Rests by the prime number 99,991', so: 'Two rests multiplied can have ten digits. That is too long for 32 bits, so take 64-bit numbers in Java and C++.', met: ({ buns: n, people: k }) => n + k > 21500 },
  ],
  hints: [
    'Lay all buns next to each other in one row. How could you show with a few pencils who gets which part of the row?',
    'For three people you need two pencils. Two of them may lie side by side, and one may lie at the very end. What does that mean?',
    'Buns and pencils together fill a fixed number of places. As soon as you know which places hold the pencils, you know everything. In how many ways can these places be chosen?',
  ],
  asks: {
    views: { shares: { type: 'grid', label: 'one row for each way to share' } },
    *steps() {
      const rows = [], top = NAMES.slice(0, 3), draw = (tone) => ({ shares: { rows: [...rows, ...range(rows.length, 4).map(() => ['', '', ''])], top, tone } })
      rows.push(['oo', 'o', 'o'])
      yield { say: 'Four buns are left for Ann, Ben and Cem. One way to share them: Ann gets two, Ben and Cem get one each.', ...draw({ now: [[0, 0], [0, 1], [0, 2]] }) }
      rows.push(['o', 'oo', 'o'])
      yield { say: 'If Ben gets the two, that is another way. It matters who gets how many.', ...draw({ now: [[1, 0], [1, 1], [1, 2]] }) }
      rows.push(['', 'oooo', ''])
      yield { say: 'Somebody may also get nothing. Here Ben takes all four.', ...draw({ now: [[2, 0], [2, 1], [2, 2]] }) }
      yield { say: 'All buns are alike. If Ann and Ben swap a bun, both still have as many as before, so this is no new way.', ...draw({ bad: [[0, 0], [0, 1]] }) }
      rows.push(['…', '…', '…'])
      yield { say: 'There are 15 ways in all. Return 15. For larger counts return the rest that is left by 99,991.', ...draw({ good: range(0, 3).flatMap((r) => range(0, 3).map((c) => [r, c])) }) }
    },
  },
  cases: [
    { name: 'One person takes everything', in: { buns: 5, people: 1 } },
    { name: 'Nothing left and one person', in: { buns: 0, people: 1 } },
    { name: 'A single bun', in: { buns: 1, people: 8 } },
    { name: 'As many buns as people', in: { buns: 6, people: 6 } },
    { name: 'Fewer buns than people', in: { buns: 3, people: 7 } },
    { name: 'One more than a hundred', in: { buns: 100, people: 2 } },
    { name: 'The count has six digits', in: { buns: 10, people: 11 } },
    { name: 'Five buns for a whole team', in: { buns: 5, people: 22 } },
    { name: 'Many buns for three', in: { buns: 700, people: 3 } },
  ],
  large: [12, 1000, 30000],
  random: (r, n) => (n ? { buns: r.int(n >> 1, n), people: r.int(n >> 1, n) } : { buns: r.int(0, 5), people: r.int(1, 5) }),
  worst: (n) => ({ buns: n, people: n }),

  approaches: [
    {
      id: 'one-person-after-the-other',
      name: 'Let one person after the other take some',
      time: 'O(2ⁿ⁺ᵏ)', space: 'O(k)',
      cost: 'n is the number of buns, k the number of people. Every way is walked through on its own. For 20 buns and 20 people that would be 69 billion walks.',
      idea: [
        'The first person takes none, or one, or two and so on, up to all buns. For each of these choices let the next person do the same with the buns that are left.',
        'The last person has no choice and takes the rest. So each time the last one has their turn, one more way is complete.',
      ],
      right: 'Two different ways differ at some person. At the first of them the walks part, so no way comes up twice. And whoever gets how many in a given way, there is a walk in which everyone takes just that number.',
      use: 'To check a faster solution with small numbers, or when the ways themselves are wanted and not only their count.',
      views: { shares: { type: 'grid', label: 'the ways found last' }, tally: { type: 'row', label: 'ways found, by how many Ann takes' } },
      *steps({ buns: n, people: k }) {
        const names = NAMES.slice(0, k), found = [], tally = range(0, n + 1).map(() => 0), LINES = 4
        const draw = (tone) => {
          const last = found.slice(-LINES), r = last.length - 1
          return { shares: { rows: [...last, ...range(last.length, LINES).map(() => names.map(() => ''))], top: names, tone: { now: tone && r >= 0 ? names.map((_, c) => [r, c]) : [] } }, tally: { cells: tally, tone: tone ? { now: [found.at(-1)[0]] } : {} } }
        }
        yield { at: 'start', say: `${n ? buns(n) : 'No bun'} for ${listed(names)}. Ann may take ${n ? `0 to ${n}` : 'nothing only'}. Whatever she leaves goes on to the next one.`, vars: { found: 0 }, ...draw(false) }
        function* share(left, taken) {
          if (taken.length === k - 1) {
            const all = [...taken, left]
            found.push(all)
            tally[all[0]]++
            yield { at: 'rest', say: k === 1 ? `Ann is the only one, so she gets ${n === 1 ? 'the bun' : n ? `all ${n}` : 'the empty tray'}. That is way 1.` : `${listed(names.slice(0, -1).map((x, i) => `${x} takes ${all[i] || 'none'}`))}, so ${left ? `${left} ${left === 1 ? 'is' : 'are'} left for ${names.at(-1)}` : `nothing is left for ${names.at(-1)}`}. That is way ${found.length}.`, vars: { found: found.length }, ...draw(true) }
            return
          }
          for (let take = 0; take <= left; take++) yield* share(left - take, [...taken, take])
        }
        yield* share(n, [])
        yield { at: 'end', say: k > 1 && n ? `Add up what was found for each number that Ann can take: ${tally.join(' + ')} = ${found.length}.` : `There ${found.length === 1 ? 'is 1 way' : `are ${found.length} ways`} in all.`, vars: { ways: found.length }, ...draw(false) }
        return found.length % P
      },
      code: {
        python: `
P = 99991

def ways_to_share(buns, people):
    def share(left, person):
        if person == people:
            return 1                         #@ rest
        ways = 0
        for take in range(left + 1):
            ways += share(left - take, person + 1)
        return ways

    ways = share(buns, 1)                    #@ start
    return ways % P                          #@ end
`,
        js: `
const P = 99991;

function waysToShare(buns, people) {
  function share(left, person) {
    if (person === people) return 1;         //@ rest
    let ways = 0;
    for (let take = 0; take <= left; take++) {
      ways += share(left - take, person + 1);
    }
    return ways;
  }

  const ways = share(buns, 1);               //@ start
  return ways % P;                           //@ end
}
`,
        java: `
class Solution {
  static final int P = 99991;

  static long share(int left, int person, int people) {
    if (person == people) return 1;          //@ rest
    long ways = 0;
    for (int take = 0; take <= left; take++) {
      ways += share(left - take, person + 1, people);
    }
    return ways;
  }

  static int waysToShare(int buns, int people) {
    long ways = share(buns, 1, people);      //@ start
    return (int) (ways % P);                 //@ end
  }
}
`,
        cpp: `
const int P = 99991;

long long share(int left, int person, int people) {
  if (person == people) return 1;            //@ rest
  long long ways = 0;
  for (int take = 0; take <= left; take++) {
    ways += share(left - take, person + 1, people);
  }
  return ways;
}

int waysToShare(int buns, int people) {
  long long ways = share(buns, 1, people);   //@ start
  return ways % P;                           //@ end
}
`,
      },
    },
    {
      id: 'one-more-person',
      name: 'Add one person at a time in a table',
      time: 'O(n · k)', space: 'O(n)',
      cost: 'One addition for each person and each number of buns. For 30,000 of both these are 900 million additions, which is slow in Python and too much for many judges.',
      idea: [
        'The slow way asks the same small question again and again: in how many ways can 2 buns be shared among 2 people? So answer all small questions first and write them into a table, a row for each number of people and a column for each number of buns.',
        'With one person there is always 1 way. Now let one more person come in. Either the new one gets nothing. Then the others share all buns, and that number stands right above. Or the new one gets something. Then hand over one bun now, and one bun less is to be shared among the same people. That number stands on the left.',
      ],
      right: 'The new person gets nothing or at least one bun, never both, so the two groups have no way in common and together they are all. Handing over the first bun changes nothing for the rest: every way to share one bun less gives exactly one way of the second group. Both numbers stand in the table before they are needed.',
      use: 'When there are more rules, such as “nobody takes more than three”. Then only the rule for a place changes, while the short formula no longer fits.',
      views: { table: { type: 'grid', label: 'people down, number of buns across' } },
      *steps({ buns: n, people: k }) {
        const rows = [range(0, n + 1).map(() => 1)], left = NAMES.slice(0, k).map((x, i) => (i ? `+ ${x}` : x)), top = range(0, n + 1)
        const draw = (tone) => ({ table: { rows: range(0, k).map((r) => top.map((c) => rows[r]?.[c] ?? '')), left, top, tone } })
        yield { at: 'one', say: 'Ann alone takes all buns, however many there are. So her row has a 1 in every place.', vars: { person: 1 }, ...draw({ now: top.map((c) => [0, c]) }) }
        for (let person = 2; person <= k; person++) {
          const row = [1], name = NAMES[person - 1], r = person - 1
          rows.push(row)
          yield { at: 'person', say: `${name} comes in. If there are 0 buns, there is still 1 way: nobody gets anything.`, vars: { person }, ...draw({ now: [[r, 0]] }) }
          for (let b = 1; b <= n; b++) {
            row.push(rows[r - 1][b] + row[b - 1])
            yield { at: 'add', say: `${buns(b)}: ${name} gets nothing in ${rows[r - 1][b]} ${rows[r - 1][b] === 1 ? 'way' : 'ways'} (above). Or ${name} is handed one now, and ${b === 1 ? 'none is' : `${b - 1} ${b === 2 ? 'is' : 'are'}`} left to share: ${row[b - 1]} (left). Sum ${row[b]}.`, vars: { person, b }, ...draw({ pair: [[r - 1, b], [r, b - 1]], now: [[r, b]] }) }
          }
        }
        const last = rows.at(-1)[n]
        yield { at: 'end', say: `The last place belongs to ${k === 1 ? '1 person' : `${k} people`} and ${buns(n)}: ${last} ${last === 1 ? 'way' : 'ways'}.`, vars: { person: k }, ...draw({ good: [[k - 1, n]] }) }
        return last % P
      },
      code: {
        python: `
P = 99991

def ways_to_share(buns, people):
    ways = [1] * (buns + 1)                  #@ one
    for person in range(2, people + 1):      #@ person
        for b in range(1, buns + 1):
            ways[b] = (ways[b] + ways[b - 1]) % P   #@ add
    return ways[buns]                        #@ end
`,
        js: `
const P = 99991;

function waysToShare(buns, people) {
  const ways = new Array(buns + 1).fill(1);  //@ one
  for (let person = 2; person <= people; person++) {   //@ person
    for (let b = 1; b <= buns; b++) {
      ways[b] = (ways[b] + ways[b - 1]) % P;   //@ add
    }
  }
  return ways[buns];                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final int P = 99991;

  static int waysToShare(int buns, int people) {
    int[] ways = new int[buns + 1];
    Arrays.fill(ways, 1);                    //@ one
    for (int person = 2; person <= people; person++) {   //@ person
      for (int b = 1; b <= buns; b++) {
        ways[b] = (ways[b] + ways[b - 1]) % P;   //@ add
      }
    }
    return ways[buns];                       //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

const int P = 99991;

int waysToShare(int buns, int people) {
  vector<int> ways(buns + 1, 1);             //@ one
  for (int person = 2; person <= people; person++) {   //@ person
    for (int b = 1; b <= buns; b++) {
      ways[b] = (ways[b] + ways[b - 1]) % P;   //@ add
    }
  }
  return ways[buns];                         //@ end
}
`,
      },
    },
    {
      id: 'places-of-the-dividers',
      name: 'Choose the places of the dividers',
      time: 'O(k + log P)', space: 'O(1)',
      cost: 'Two multiplications for each divider, and one power at the end with about 17 rounds of squaring. The number of buns does not matter at all.',
      idea: [
        'Lay all buns in one row and put a divider between the part of one person and the part of the next. For three people that takes two dividers. What stands before the first one is for Ann, what stands between them is for Ben, the rest is for Cem.',
        'So a way to share is the same thing as a row of buns and dividers. With 4 buns and 2 dividers the row has 6 places. Once you know which places hold the dividers, the buns fill up the others.',
        'The first divider has 6 places to choose from, the next one 5. But dividers look alike, so it does not matter which of them was put down first. Divide by the number of orders in which the same dividers can be put down, here 2.',
      ],
      right: [
        'Every way to share gives one row, and from every row you can read off one way by counting the buns between the dividers. So there are exactly as many ways as rows, and a row is fixed by the places of its dividers. An empty part is no exception: two dividers side by side mean that somebody gets nothing.',
        'Rests cannot be divided like ordinary numbers. Instead multiply by the inverse, the number that turns the divisor into the rest 1. For a prime `P` that is the divisor to the power of `P - 2`. It exists because all factors of `same` are smaller than `P`.',
      ],
      use: 'Whenever equal things go to different places and there is no further rule. For an exact answer in place of a rest, multiply and divide in turns.',
      views: { tray: { type: 'row', label: 'buns (o) and dividers (|) in one row' }, shares: { type: 'grid', label: 'who gets how many' } },
      *steps({ buns: n, people: k }) {
        const names = NAMES.slice(0, k), places = n + k - 1, none = names.map(() => '')
        const draw = (cells, tone, shares = none) => ({ tray: { cells, tone }, shares: { rows: [shares], top: names, tone: {} } })
        const show = (shares) => { const cells = rowOf(shares); return draw(cells, { now: bars(cells) }, shares) }
        let ways = 1, same = 1
        if (k === 1) {
          yield { at: 'start', say: `Ann is alone, so no divider is needed. ${n ? 'She gets the whole row.' : 'There is nothing to share.'}`, vars: { places }, ...draw(rowOf([n]), {}, [n]) }
          yield { at: 'divide', say: 'Nothing is chosen, so there is 1 way.', vars: { ways, same }, ...draw(rowOf([n]), {}, [n]) }
          return 1
        }
        const d = k - 1, many = d === 1 ? '1 divider' : `${d} dividers`, even = names.map((_, i) => Math.floor(n / k) + (i < n % k ? 1 : 0))
        yield { at: 'start', say: n ? `Lay ${n === 1 ? 'the bun' : `all ${n} buns`} in one row. Who gets which part? For ${k} people, ${many} ${d === 1 ? 'shows' : 'show'} it.` : `There are no buns, only the ${many} between the ${k} people.`, vars: { places }, ...draw(n ? range(0, n).map(() => 'o') : rowOf(even), {}) }
        if (n) {
          yield { at: [], say: `Put in the ${many}. What stands before the first one is for Ann: ${even[0]}. ${k === 2 ? `The rest is for Ben: ${even[1]}.` : `The next parts are for ${listed(names.slice(1).map((x, i) => `${x} (${even[i + 1]})`))}.`}`, vars: { places }, ...show(even) }
          const moved = [even[0] - 1, even[1] + 1, ...even.slice(2)]
          yield { at: [], say: `Move the first divider one place to the left. Ann gets ${moved[0]} now and Ben ${moved[1]}. A new row is a new way to share.`, vars: { places }, ...show(moved) }
          const apart = k > 2 ? [moved[0] + moved[1], 0, ...moved.slice(2)] : [0, n]
          yield { at: [], say: k > 2 ? 'Two dividers may stand side by side. There is nothing between them, so Ben gets nothing.' : 'The divider may also stand at the very beginning. Nothing is before it, so Ann gets nothing.', vars: { places }, ...show(apart) }
          const only = rowOf(apart).map((c) => (c === '|' ? '|' : ''))
          yield { at: [], say: `${buns(n)} and ${many} always fill ${places} places. If only the dividers are known, the buns fill up the others. So just the dividers are chosen.`, vars: { places }, ...draw(only, { now: bars(only) }) }
        }
        const down = [], put = range(0, places).filter((i) => i % 2 === 1).concat(range(0, places).filter((i) => i % 2 === 0)).slice(0, d)
        for (let divider = 1; divider < k; divider++) {
          const free = n + k - divider, before = ways
          ways *= free
          same *= divider
          const open = range(0, places).filter((i) => !down.includes(i)), cells = range(0, places).map((i) => (down.includes(i) ? '|' : ''))
          yield { at: 'place', say: divider === 1 ? `Count the choices. The first divider can go to ${free === 1 ? 'the only place' : `any of the ${free} places`}.` : `${divider === 2 ? 'The second one' : `Number ${divider}`} has ${free === 1 ? '1 place' : `${free} places`} left. So there are ${before} · ${free} = ${ways} ways to put them down one after the other.`, vars: { places, ways: ways % P, same: same / divider % P }, ...draw(cells, { pair: open, now: down }) }
          down.push(put[divider - 1])
        }
        const cells = range(0, places).map((i) => (down.includes(i) ? '|' : 'o')), [a, b] = down, shares = []
        cells.reduce((sum, c, i) => { if (c === '|') { shares.push(sum); return 0 } if (i === places - 1) shares.push(sum + 1); return sum + 1 }, 0)
        while (shares.length < k) shares.push(0)
        if (d > 1) yield { at: 'same', say: `But dividers look alike. First place ${a} and then ${b} gives the same row as first ${b} and then ${a}. ${d === 2 ? 'So each row was counted 2 times.' : `${d} dividers have ${same} such orders.`}`, vars: { places, ways: ways % P, same: same % P }, ...draw(cells, { now: down }, shares) }
        else yield { at: 'same', say: 'There is only this one divider, so no row was counted twice.', vars: { places, ways, same }, ...draw(cells, { now: down }, shares) }
        const exact = ways / same, back = power(same, P - 2)
        yield { at: 'divide', say: `${ways} / ${same} = ${exact}. So there ${exact === 1 ? 'is 1 way' : `are ${exact} ways`} to share.`, vars: { places, ways: ways % P, same: same % P }, ...draw(cells, { good: range(0, places) }, shares) }
        if (same > 1) yield { at: [], say: `The code has only rests, and those cannot be divided. So it multiplies by the inverse of ${same}, which is ${said(back)}: ${ways % P} · ${said(back)} divided by 99,991 leaves ${exact % P} too.`, vars: { places, ways: ways % P, same: same % P }, ...draw(cells, { good: range(0, places) }, shares) }
        return exact % P
      },
      code: {
        python: `
P = 99991

def ways_to_share(buns, people):
    ways, same = 1, 1                        #@ start
    for divider in range(1, people):
        ways = ways * (buns + people - divider) % P   #@ place
        same = same * divider % P            #@ same
    return ways * pow(same, P - 2, P) % P    #@ divide
`,
        js: `
const P = 99991;

function power(base, exponent) {
  let result = 1;
  while (exponent > 0) {
    if (exponent % 2 === 1) result = result * base % P;
    base = base * base % P;
    exponent = Math.floor(exponent / 2);
  }
  return result;
}

function waysToShare(buns, people) {
  let ways = 1, same = 1;                    //@ start
  for (let divider = 1; divider < people; divider++) {
    ways = ways * (buns + people - divider) % P;   //@ place
    same = same * divider % P;               //@ same
  }
  return ways * power(same, P - 2) % P;      //@ divide
}
`,
        java: `
class Solution {
  static final long P = 99991;

  static long power(long base, long exponent) {
    long result = 1;
    while (exponent > 0) {
      if (exponent % 2 == 1) result = result * base % P;
      base = base * base % P;
      exponent /= 2;
    }
    return result;
  }

  static int waysToShare(int buns, int people) {
    long ways = 1, same = 1;                 //@ start
    for (int divider = 1; divider < people; divider++) {
      ways = ways * (buns + people - divider) % P;   //@ place
      same = same * divider % P;             //@ same
    }
    return (int) (ways * power(same, P - 2) % P);   //@ divide
  }
}
`,
        cpp: `
const long long P = 99991;

long long power(long long base, long long exponent) {
  long long result = 1;
  while (exponent > 0) {
    if (exponent % 2 == 1) result = result * base % P;
    base = base * base % P;
    exponent /= 2;
  }
  return result;
}

int waysToShare(int buns, int people) {
  long long ways = 1, same = 1;              //@ start
  for (int divider = 1; divider < people; divider++) {
    ways = ways * (buns + people - divider) % P;   //@ place
    same = same * divider % P;               //@ same
  }
  return ways * power(same, P - 2) % P;      //@ divide
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets each bun choose its person, as if the buns were different',
      js: `
function waysToShare(buns, people) {
  let ways = 1;
  for (let i = 0; i < buns; i++) ways = ways * people % 99991;
  return ways;
}
`,
    },
    {
      name: 'Wants everybody to get at least one bun',
      js: `
function waysToShare(buns, people) {
  if (buns < people) return buns === 0 && people === 1 ? 1 : 0;
  let row = [1];
  for (let i = 1; i < buns; i++) row = Array.from({ length: Math.min(i + 1, people) }, (_, j) => ((row[j] ?? 0) + (row[j - 1] ?? 0)) % 99991);
  return row[people - 1] ?? 0;
}
`,
    },
    {
      name: 'Takes as many dividers as people',
      js: `
function waysToShare(buns, people) {
  let ways = new Array(buns + 1).fill(1);
  for (let person = 1; person <= people; person++) for (let b = 1; b <= buns; b++) ways[b] = (ways[b] + ways[b - 1]) % 99991;
  return ways[buns];
}
`,
    },
    {
      name: 'Looks only at the numbers and not at who gets them',
      js: `
function waysToShare(buns, people) {
  const ways = new Array(buns + 1).fill(0);
  ways[0] = 1;
  for (let part = 1; part <= people; part++) for (let b = part; b <= buns; b++) ways[b] = (ways[b] + ways[b - part]) % 99991;
  return ways[buns];
}
`,
    },
  ],
  mistakes: [
    { title: 'Letting each bun choose its person', text: 'Three people for the first bun, three for the second and so on: 3 · 3 · 3 · 3 = 81. That is right for four different cakes. With equal buns “the first one for Ann, the second for Ben” and the other way round are the same.', wrong: 'Lets each bun choose its person, as if the buns were different', shows: { buns: 2, people: 2 } },
    { title: 'Forgetting that somebody may get nothing', text: 'Whoever puts the dividers only into the gaps between two buns never gets an empty part. For 4 buns and 3 people that gives 3 ways and not 15. Dividers may stand side by side and at both ends.', wrong: 'Wants everybody to get at least one bun', shows: { buns: 3, people: 2 } },
    { title: 'One divider too many', text: 'Three people need two dividers, not three. The part behind the last divider belongs to the last person. With one more it is as if somebody else came along and took a share.', wrong: 'Takes as many dividers as people', shows: { buns: 1, people: 3 } },
    { title: 'Sorting the shares', text: 'Ann 3, Ben 1 and Ann 1, Ben 3 are two different ways. Whoever only asks how 4 can be split into numbers finds 4, 3 + 1, 2 + 2 and 2 + 1 + 1 and stops at 4 ways.', wrong: 'Looks only at the numbers and not at who gets them', shows: { buns: 3, people: 2 } },
    { title: 'Dividing the rests', text: 'As long as `ways` is below 99,991, an ordinary division works. That goes well for small numbers and then fails without a word. For 10 buns and 11 people the rests are 18,061 and 29,124, and one divided by the other is no whole number at all.' },
  ],
  questions: [
    { q: 'Why is it called stars and bars?', a: 'Many people draw the things as stars and the dividers as upright bars, so that `**|*|*` stands for 2, 1 and 1. Any two signs will do.' },
    { q: 'What if everybody has to get at least one?', a: 'Give everybody one bun first. Then share the others as before, with nobody left empty-handed. For 4 buns and 3 people only 1 bun is still to be shared, and that makes 3 ways.' },
    { q: 'Why do 4 buns for 3 people and 2 buns for 5 people both give 15?', a: 'The first row has 4 buns and 2 dividers, the second one 2 buns and 4 dividers. Turn every bun into a divider and every divider into a bun, and each row of the one kind becomes a row of the other.' },
    { q: 'How many different throws are there with five equal dice?', a: 'Share five dice among six faces: the first part says how many show a 1, the next how many show a 2. That is a row with 5 dice and 5 dividers, and 5 of 10 places can be chosen in 10 · 9 · 8 · 7 · 6 / 120 = 252 ways. The 120 are the orders of the same five.' },
    { q: 'What if nobody may take more than three?', a: 'Then the dividers can no longer stand anywhere. Use the table and leave out the ways in which the new person takes too much, or count all ways and take off those that break the rule.' },
  ],
  related: ['choose-k-of-n-with-a-remainder', 'ways-through-a-grid', 'ways-to-split-n-into-parts', 'inverse-for-dividing-with-remainders'],
}
