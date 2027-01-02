const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const fits = (x) => !/(.)\1/.test(String(x))
const counted = (from, to) => range(Math.max(1, from), to + 1).filter(fits).length
const many = (n, one) => (n === 1 ? `1 ${one}` : `${n} ${one}s`)
const digitsOf = (n) => [...String(n)].map(Number)
// The tree along n: at every place the branches that leave n, the one with an equal neighbour and the one that follows n.
// Branches that behave alike share a node when there would be too many.
const treeOf = (digits) => {
  const size = digits.length, build = (together) => {
    const nodes = [{ kind: 'limit', label: '·'.repeat(size), kids: [] }]
    let at = 0, last = -1, leaves = 1
    digits.forEach((most, place) => {
      const front = digits.slice(0, place).join(''), rest = size - 1 - place
      const kids = range(0, most + 1).map((d) => ({ digits: [d], kind: d === last ? 'bad' : place === 0 && d === 0 ? 'short' : d < most ? 'free' : 'limit' }))
      const free = kids.filter((k) => k.kind === 'free')
      const list = together && free.length > 1 ? [...kids.filter((k) => k.kind === 'short'), { kind: 'free', digits: free.flatMap((k) => k.digits) }, ...kids.filter((k) => ['bad', 'limit'].includes(k.kind))] : kids
      if (at === null) return
      const from = at
      at = null
      for (const k of list) {
        const id = nodes.push({ ...k, place, rest, kids: [], label: k.digits.length > 1 ? `${k.digits[0]}–${k.digits.at(-1)}` : front + k.digits[0] + '·'.repeat(rest) }) - 1
        nodes[from].kids.push(id)
        if (k.kind === 'limit') at = id
      }
      leaves += list.length - 1
      last = most
    })
    return { nodes, leaves }
  }
  const single = build(false)
  return (single.leaves > 8 ? build(true) : single).nodes
}

export default {
  rank: 526,
  title: 'Numbers without equal neighbouring digits',
  known: ['digit dynamic programming'],
  also: ['count special integers', 'digit dp', 'numbers without consecutive equal digits'],
  level: 'medium',
  tags: ['dynamic programming', 'digit by digit', 'memoization', 'counting', 'maths'],
  topics: [],
  about: 'A badge printer jams when a digit comes twice in a row. How many of the numbers from 1 to n can it print?',

  task: [
    'A club gives its members the numbers 1, 2, 3 and so on, up to `n`. The old machine that stamps the badges has a fault: it jams when it has to stamp the same digit twice in a row. So 100, 122 and 3,558 cannot be stamped. 121 can, because its two ones do not stand side by side.',
    'Return how many of the numbers from 1 to `n` can be stamped. `n` itself is one of them if its digits allow it.',
  ],
  call: {
    name: 'countBadges',
    takes: { n: { type: 'long', label: 'Last number n', min: 1, max: 1000000000000000, most: 9999 } },
    gives: 'long',
  },
  examples: [
    { in: { n: 213 }, out: 183, why: '9 numbers with one digit, 81 with two, 81 from 100 to 199, and 12 from 200 to 213. 211 is not among them.' },
    { in: { n: 100 }, out: 90, why: '11, 22 and so on up to 99 fall out, and so does 100 with its two zeros.' },
    { in: { n: 9 }, out: 9, why: 'A single digit has no neighbour.' },
    { in: { n: 2447 }, out: 1827, why: 'The numbers from 2,440 to 2,447 all begin with 244, so none of them can be stamped.' },
  ],
  limits: [
    { is: 'n from 1 to 1,000,000,000,000,000', so: 'Testing every number would take months. But n has only 16 digits, and going along them is enough.' },
  ],
  hints: [
    'Write a number up to 213 from the left. If you begin with a 1, what may follow? And if you begin with a 2?',
    'As soon as one digit is smaller than the one of `n` at the same place, the rest may be anything. How many choices does every further place have then?',
    'After any digit exactly nine others may follow, never ten and never eight. What does that remind you of, if you think of how numbers are written?',
  ],
  asks: {
    views: { badge: { type: 'row', label: 'the digits on a badge', index: false } },
    *steps({ n }) {
      const draw = (say, x, tone, places = [...String(x)].map((_, i) => i)) => ({ say, badge: { cells: String(x), tone: { [tone]: places } } })
      yield draw(`Which of the numbers from 1 to ${n} can be stamped? 120 can: 1 and 2 are different, and so are 2 and 0.`, 120, 'good')
      yield draw('121 can be stamped too. The 1 is there twice, but another digit stands between.', 121, 'good')
      yield draw('122 cannot. The two digits at the end are the same and stand side by side.', 122, 'bad', [1, 2])
      yield draw('Zeros count like all other digits, so 100 cannot be stamped either.', 100, 'bad', [1, 2])
      yield draw('A number with one digit always can. It has no neighbour.', 7, 'good')
      yield draw(`${n} is the last one, and it can be stamped. In all ${counted(1, n)} numbers can. Return ${counted(1, n)}.`, n, 'good')
    },
  },
  hidden: [
    { name: 'The first number', in: { n: 1 }, breaks: 'Code that leaves out n itself.', catches: ['Leaves out n itself'] },
    { name: 'The first one with two digits', in: { n: 10 }, breaks: 'Code that counts only the numbers with as many digits as n.', catches: ['Leaves out n itself', 'Counts only the numbers with as many digits as n'] },
    { name: 'The first one that falls out', in: { n: 11 }, breaks: 'Code that counts only the numbers with as many digits as n.', catches: ['Counts only the numbers with as many digits as n'] },
    { name: 'All numbers with two digits', in: { n: 99 }, breaks: 'Code that counts only the numbers with as many digits as n.', catches: ['Counts only the numbers with as many digits as n'] },
    { name: 'Up, down and up again', in: { n: 3524 }, breaks: 'Code that allows no digit twice, wherever it stands.', catches: ['Allows no digit twice, wherever it stands', 'Leaves out n itself', 'Counts only the numbers with as many digits as n'] },
    { name: 'Only nines', in: { n: 9999 }, breaks: 'Code that allows no digit twice, wherever it stands.', catches: ['Allows no digit twice, wherever it stands', 'Counts only the numbers with as many digits as n'] },
    { name: 'Two zeros inside', in: { n: 5003 }, breaks: 'Code that goes on along n behind two equal digits.', catches: ['Allows no digit twice, wherever it stands', 'Goes on along n behind two equal digits', 'Counts only the numbers with as many digits as n'] },
    { name: 'Equal digits at the very end', in: { n: 8766 }, breaks: 'Code that allows no digit twice, wherever it stands.', catches: ['Allows no digit twice, wherever it stands', 'Counts only the numbers with as many digits as n'] },
    { name: 'A larger digit after equal ones', in: { n: 33908 }, breaks: 'Code that goes on along n behind two equal digits.', catches: ['Allows no digit twice, wherever it stands', 'Goes on along n behind two equal digits', 'Counts only the numbers with as many digits as n'] },
    { name: 'Six digits', in: { n: 909090 }, breaks: 'Code that leaves out n itself.', catches: ['Allows no digit twice, wherever it stands', 'Leaves out n itself', 'Counts only the numbers with as many digits as n'] },
    { name: 'Random, size 1,000,000,000,000,000', size: 1000000000000000, make: 'random', breaks: 'Ways that are right but too slow. “Test every number” runs out of time here.', catches: ['test-every-number', 'Allows no digit twice, wherever it stands', 'Goes on along n behind two equal digits', 'Leaves out n itself', 'Counts only the numbers with as many digits as n'] },
    { name: 'Hardest, size 1,000,000,000,000,000', size: 1000000000000000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Test every number” runs out of time here.', catches: ['test-every-number', 'Allows no digit twice, wherever it stands', 'Goes on along n behind two equal digits', 'Leaves out n itself', 'Counts only the numbers with as many digits as n'] },
  ],
  random: (r, n) => ({ n: n ? r.int(Math.ceil(n * 0.9), n) : r.int(1, r.pick([60, 999, 9999])) }),
  worst: (n) => ({ n }),

  approaches: [
    {
      id: 'test-every-number',
      name: 'Test every number',
      time: 'O(n log n)', space: 'O(1)',
      cost: 'For each number up to n all its digits are compared with their neighbours, at most 16. For a million numbers that is a moment, for 10¹⁵ it takes months.',
      idea: [
        'Go from 1 to `n`. Take each number apart from the right: the last digit is the rest after dividing by 10, and the division itself leaves the digits before it.',
        'If a digit equals the one before it, the number falls out. All others are counted.',
      ],
      right: 'Every number up to `n` is looked at once, and in each one every pair of neighbours. So the count says exactly what is asked for.',
      use: 'For small n, and to check the faster ways. Look at the counts while it runs: they repeat, and that is what the other ways make use of.',
      views: { number: { type: 'row', label: 'the number that is tested', index: false }, tens: { type: 'grid', label: 'count per ten, a row per hundred' } },
      *steps({ n }) {
        const rows = []
        let count = 0
        const draw = (at, say, x, tone, marks = {}, soFar = count) => ({ at, say, vars: { count: soFar }, number: { cells: String(x), tone }, tens: { rows: rows.length ? rows.slice(-5) : [Array(10).fill('')], top: range(0, 10).map((t) => `${t}_`), tone: marks } })
        yield draw('each', `Go through all numbers from 1 to ${n}, and compare the digits that stand side by side.`, 1, { now: [0] })
        if (n >= 10) yield draw('count', '10 can be stamped, 1 and 0 are different. That makes 10.', 10, { good: [0, 1] }, {}, 10)
        if (n >= 11) yield draw('equal', '11 is the first one that falls out.', 11, { bad: [0, 1] }, {}, 10)
        let before = 0
        for (let h = 0; h * 100 <= n; h++) {
          const from = h * 100, to = Math.min(n, from + 99), cells = range(0, 10).map((t) => (from + t * 10 > n ? '' : counted(from + t * 10, Math.min(n, from + t * 10 + 9)))), sum = counted(from, to), whole = to === from + 99
          rows.push(cells); count += sum
          const line = Math.min(rows.length, 5) - 1, none = range(0, 10).filter((t) => cells[t] === 0), last = to
          const why = !sum ? `all begin with ${h} and have equal digits there. None can be stamped.` : none.length === 1 && h ? `${many(sum, 'number')}. The ten from ${from + none[0] * 10} on gives none, it begins with ${h}${none[0]}.` : !h && whole ? '9 in every ten, that makes 90.' : `${many(sum, 'number')} can be stamped.`
          yield draw('count', `${Math.max(1, from)} to ${to}: ${why}${h && whole && sum && sum === before ? ` ${sum} again, as in the hundred before.` : ''}${h ? ` So far ${count}.` : ''}`, last, fits(last) ? { good: range(0, String(last).length) } : { bad: range(0, String(last).length).filter((i) => String(last)[i] === String(last)[i - 1] || String(last)[i] === String(last)[i + 1]) }, { good: cells.flatMap((c, t) => (c ? [[line, t]] : [])), bad: none.map((t) => [line, t]) })
          before = sum
        }
        yield draw('end', `All ${many(n, 'number')} are tested. ${count} can be stamped.`, n, {})
        return count
      },
      code: {
        python: `
def count_badges(n):
    count = 0
    for number in range(1, n + 1):               #@ each
        rest, fits = number, True
        while rest >= 10 and fits:
            digit = rest % 10
            rest //= 10
            fits = rest % 10 != digit            #@ equal
        if fits:
            count += 1                           #@ count
    return count                                 #@ end
`,
        js: `
function countBadges(n) {
  let count = 0;
  for (let number = 1; number <= n; number++) {  //@ each
    let rest = number, fits = true;
    while (rest >= 10 && fits) {
      const digit = rest % 10;
      rest = (rest - digit) / 10;
      fits = rest % 10 !== digit;                //@ equal
    }
    if (fits) count++;                           //@ count
  }
  return count;                                  //@ end
}
`,
        java: `
class Solution {
  static long countBadges(long n) {
    long count = 0;
    for (long number = 1; number <= n; number++) {   //@ each
      long rest = number;
      boolean fits = true;
      while (rest >= 10 && fits) {
        long digit = rest % 10;
        rest /= 10;
        fits = rest % 10 != digit;               //@ equal
      }
      if (fits) count++;                         //@ count
    }
    return count;                                //@ end
  }
}
`,
        cpp: `
long long countBadges(long long n) {
  long long count = 0;
  for (long long number = 1; number <= n; number++) {   //@ each
    long long rest = number;
    bool fits = true;
    while (rest >= 10 && fits) {
      int digit = rest % 10;
      rest /= 10;
      fits = rest % 10 != digit;                 //@ equal
    }
    if (fits) count++;                           //@ count
  }
  return count;                                  //@ end
}
`,
      },
    },
    {
      id: 'follow-the-limit',
      name: 'Write the numbers digit by digit along n',
      time: 'O(log n)', space: 'O(log n)',
      cost: 'n has about log n digits, at most 16. A free question depends only on the place and the last digit, so there are at most 16 · 11 of them. Each tries ten digits once.',
      idea: [
        'Write all numbers at once, from the left. At first you are on the limit: the digit may not be larger than the one of `n` at this place. If you take the same digit as `n`, you stay on the limit.',
        'If you take a smaller one, the number stays below `n`, whatever follows. From then on it is free: every digit may follow except the one written last.',
        'So a function needs three things: the place, the last digit, and whether the number is still on the limit. The answers of free questions are remembered, because they come up again and again.',
        'A 0 at the front stands for a number with fewer digits. It is not a digit yet, so another 0 may follow it.',
      ],
      right: 'Compare a number with `n` from the left. At the first place where they differ, the smaller digit decides, and no later digit can change that. So the limit has to be watched on one single path only. Every other number leaves this path at exactly one place and is counted there. For what follows, only the last digit matters, so equal questions have equal answers.',
      use: 'For every question of the kind “how many numbers up to n have digits such that …”. Exchange what you remember of the digits already written, and the rest stays as it is.',
      views: { tree: { type: 'tree', label: 'beginnings, below them how many numbers' }, known: { type: 'grid', label: 'known: last digit above, row by place' } },
      *steps({ n }) {
        const digits = digitsOf(n), size = digits.length, nodes = treeOf(digits), cells = nodes.map(() => ''), notes = {}, tones = { pair: [], good: [], bad: [] }
        const memo = range(0, Math.max(1, size - 1)).map(() => Array(10).fill(''))
        // A free question, with everything that is written into the memory on the way
        const ways = (rest, last) => {
          if (!rest) return last < 0 ? 0 : 1
          if (last >= 0 && memo[rest - 1][last] !== '') return memo[rest - 1][last]
          const sum = range(0, 10).reduce((s, d) => (d === last ? s : s + ways(rest - 1, last < 0 && !d ? -1 : d)), 0)
          if (last >= 0) memo[rest - 1][last] = sum
          return sum
        }
        const draw = (at, say, now = [], marks = {}) => ({ at, say, vars: {}, tree: { cells, kids: nodes.map((k) => k.kids), notes, tone: { now, ...Object.fromEntries(Object.entries(tones).map(([t, list]) => [t, list.filter((i) => !now.includes(i))])) } }, known: { rows: memo, top: range(0, 10), tone: marks } })
        const show = (id, tone, note) => { cells[id] = nodes[id].label; tones[tone].push(id); if (note !== undefined) notes[id] = note }
        const parts = []
        let at = 0, told = false
        cells[0] = nodes[0].label; tones.pair.push(0)
        for (let place = 0; place < size; place++) {
          const most = digits[place], front = digits.slice(0, place).join(''), rest = size - 1 - place, kids = nodes[at].kids, of = (kind) => kids.filter((i) => nodes[i].kind === kind)
          yield draw('ask', place ? `${front} is still on the limit. The next digit may be at most ${most}.` : `Write the numbers from the left. The first digit may be at most ${most}, or the number gets larger than ${n}.`, [at])
          for (const id of of('short')) {
            const sum = ways(rest, -1)
            if (rest) { show(id, 'good', sum); parts.push(sum) } else { cells[id] = nodes[id].label; notes[id] = 0 }
            yield draw(rest ? 'next' : 'end', rest ? `A 0 at the front stands for the numbers with fewer digits. They are all smaller than ${n}, so they are free: ${sum} numbers.` : 'The badges begin with 1, so 0 is not counted.', [id])
          }
          const free = of('free'), list = free.flatMap((i) => nodes[i].digits)
          if (free.length) {
            const were = JSON.stringify(memo), each = ways(rest, list[0]), names = list.map((d) => `${front}${d}`)
            list.forEach((d) => ways(rest, d))
            const marks = rest ? { good: list.map((d) => [rest - 1, d]) } : {}
            free.forEach((id) => show(id, 'good', each * nodes[id].digits.length))
            parts.push(each * list.length)
            const which = list.length > 4 ? `The ${list.length} beginnings ${names[0]} to ${names.at(-1)}` : spoken(names), are = list.length > 1 ? 'are' : 'is'
            if (rest && !told) {
              told = true
              yield draw(['next', 'skip'], `${which} ${are} below ${front}${most}, so the number stays below ${n}, whatever follows. It is free: every digit may follow, except the last one again.`, free, marks)
              yield draw('keep', `${rest > 1 ? `Nine choices for each of the ${rest} places left, ${Array(rest).fill(9).join(' · ')} = ${each}` : 'One place is left, with nine choices'}${list.length > 1 ? `, for each of the ${list.length} beginnings` : ''}. The table keeps such answers for later.`, free, marks)
            } else if (rest) yield draw(['next', were === JSON.stringify(memo) ? 'known' : 'skip'], `${which} ${are} below ${front}${most} and so free. ${were === JSON.stringify(memo) ? 'The table knows the answer already' : `${many(rest, 'place')} left`}: ${each}${list.length > 1 ? ' for each' : ''}.`, free, marks)
            else yield draw(['next', 'end'], `${which} ${are} smaller than ${front}${most}, and all digits are written. That is ${many(list.length, 'number')}.`, free)
          }
          const [bad] = of('bad'), [on] = of('limit')
          if (bad !== undefined) {
            show(bad, 'bad', 0)
            const d = nodes[bad].digits[0]
            yield draw('skip', d === most ? `Now ${n} itself has a ${d} beside a ${d}. So the path along ${n} ends here, and nothing behind it counts.` : `After ${front} no second ${d} may follow. This branch is closed.`, [bad])
          }
          if (on === undefined) break
          show(on, 'pair')
          at = on
          if (!rest) {
            notes[on] = 1; parts.push(1)
            yield draw(['next', 'end'], `${n} itself follows the limit to its end. No digit stands beside an equal one, so it counts as well.`, [on])
          }
        }
        const total = parts.reduce((a, b) => a + b, 0)
        yield draw('start', `Every number has left the blue path at exactly one place, or is ${n} itself. ${parts.length > 1 ? `${parts.join(' + ')} = ${total}` : `That makes ${total}`}.`, [])
        return total
      },
      code: {
        python: `
def count_badges(n):
    digits = [int(c) for c in str(n)]
    known = {}

    def ways(place, last, on_limit):
        if place == len(digits):
            return 1 if last >= 0 else 0                 #@ end
        if not on_limit and (place, last) in known:
            return known[place, last]                    #@ known
        most = digits[place] if on_limit else 9          #@ ask
        total = 0
        for digit in range(most + 1):
            if digit == last:
                continue                                 #@ skip
            following = -1 if last < 0 and digit == 0 else digit
            total += ways(place + 1, following, on_limit and digit == most)   #@ next
        if not on_limit:                                 #@ keep
            known[place, last] = total                   #@ keep
        return total

    return ways(0, -1, True)                             #@ start
`,
        js: `
function countBadges(n) {
  const digits = [...String(n)].map(Number);
  const known = digits.map(() => []);

  function ways(place, last, onLimit) {
    if (place === digits.length) return last >= 0 ? 1 : 0;   //@ end
    if (!onLimit && known[place][last + 1] !== undefined) {
      return known[place][last + 1];                     //@ known
    }
    const most = onLimit ? digits[place] : 9;            //@ ask
    let total = 0;
    for (let digit = 0; digit <= most; digit++) {
      if (digit === last) continue;                      //@ skip
      const following = last < 0 && digit === 0 ? -1 : digit;
      total += ways(place + 1, following, onLimit && digit === most);   //@ next
    }
    if (!onLimit) known[place][last + 1] = total;        //@ keep
    return total;
  }

  return ways(0, -1, true);                              //@ start
}
`,
        java: `
class Solution {
  static long countBadges(long n) {
    String digits = Long.toString(n);
    long[][] known = new long[digits.length()][11];
    return ways(digits, 0, -1, true, known);             //@ start
  }

  static long ways(String digits, int place, int last, boolean onLimit, long[][] known) {
    if (place == digits.length()) return last >= 0 ? 1 : 0;   //@ end
    if (!onLimit && known[place][last + 1] > 0) {
      return known[place][last + 1];                     //@ known
    }
    int most = onLimit ? digits.charAt(place) - '0' : 9;   //@ ask
    long total = 0;
    for (int digit = 0; digit <= most; digit++) {
      if (digit == last) continue;                       //@ skip
      int following = last < 0 && digit == 0 ? -1 : digit;
      total += ways(digits, place + 1, following, onLimit && digit == most, known);   //@ next
    }
    if (!onLimit) known[place][last + 1] = total;        //@ keep
    return total;
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

string digits;
vector<vector<long long>> known;

long long ways(size_t place, int last, bool onLimit) {
  if (place == digits.size()) return last >= 0 ? 1 : 0;   //@ end
  if (!onLimit && known[place][last + 1] > 0) {
    return known[place][last + 1];                       //@ known
  }
  int most = onLimit ? digits[place] - '0' : 9;          //@ ask
  long long total = 0;
  for (int digit = 0; digit <= most; digit++) {
    if (digit == last) continue;                         //@ skip
    int following = last < 0 && digit == 0 ? -1 : digit;
    total += ways(place + 1, following, onLimit && digit == most);   //@ next
  }
  if (!onLimit) known[place][last + 1] = total;          //@ keep
  return total;
}

long long countBadges(long long n) {
  digits = to_string(n);
  known.assign(digits.size(), vector<long long>(11, 0));
  return ways(0, -1, true);                              //@ start
}
`,
      },
    },
    {
      id: 'count-in-nines',
      name: 'Read n with nine signs instead of ten',
      time: 'O(log n)', space: 'O(1)',
      cost: 'One multiplication and one addition for each digit of n, so at most 16 rounds. There is no table and no recursion.',
      idea: [
        'After any digit exactly nine others may follow. Number these nine from 1 to 9 in rising order and call the number a sign. After a 4 the digits 0, 1, 2, 3 have the signs 1 to 4, and 5 to 9 keep the signs 5 to 9.',
        'Now read `n` from the left as if it were written in nines: take the count so far times 9 and add the sign of the next digit. After each digit the count says how many badges there are up to the part of `n` read so far.',
        'If `n` itself has two equal neighbours, take the sign of the digit just below. If the digit is a 0, there is none below, so the sign is 0. From there on every place counts full, with a 9.',
      ],
      right: [
        'Suppose `count` badges go up to the beginning read so far, say 20 of them up to 21. A longer badge is a shorter one with an allowed digit behind it. Each of the 20 has nine such digits, except 21 itself: there only those up to the next digit of `n` count, and the sign says how many these are.',
        'That makes 19 · 9 and the sign. The 9 badges with one digit have no shorter one before them and fill up the missing nine. So it is 20 · 9 plus the sign.',
      ],
      use: 'When each place has the same number of choices, whatever stands before it. If the number changes with the last digit, as in “neighbours differ by at least 2”, take the way with the memory.',
      views: { signs: { type: 'grid', label: 'signs for the next digit (digits above)' }, read: { type: 'grid', label: 'n, its signs, and badges up to here' } },
      *steps({ n }) {
        const digits = digitsOf(n), size = digits.length, signs = Array(size).fill(''), counts = Array(size).fill('')
        let count = 0, last = 0, stopped = false
        const row = (without) => range(0, 10).map((d) => (d === without ? '' : d < without ? d + 1 : d))
        const draw = (at, say, i, without, marks, tone = {}) => ({ at, say, vars: { count }, signs: { rows: [row(without)], top: range(0, 10), tone: { gone: [[0, without]], ...marks } }, read: { rows: [digits, signs, counts], left: ['digit', 'sign', 'badges'], tone } })
        yield draw('begin', 'A number cannot begin with 0, but with nine other digits. Their signs are 1 to 9.', -1, 0, { pair: range(1, 10).map((d) => [0, d]) })
        for (const [i, digit] of digits.entries()) {
          const front = digits.slice(0, i + 1).join(''), old = count, same = i > 0 && digit === last && !stopped
          const sign = stopped ? 9 : digit < last ? digit + 1 : digit
          if (i && !stopped) yield draw(digit < last ? 'below' : 'above', same ? `After a ${last} no second ${last} may follow, but ${n} has one there. ${digit ? `The digit just below has the sign ${sign}` : 'Nothing is smaller than 0, so take 0'}. That is as far as we may go.` : `After a ${last} the nine other digits get the signs 1 to 9. The ${digit} has the sign ${sign}.`, i, last, same ? (digit ? { pair: [[0, digit - 1]] } : {}) : { now: [[0, digit]] }, { now: [[0, i]] })
          signs[i] = sign
          count = count * 9 + sign
          counts[i] = count
          const say = !i ? `The first digit of ${n} is ${digit}, and its sign is ${sign} too. There ${count === 1 ? 'is 1 badge' : `are ${count} badges`} from 1 to ${digit}.` : stopped ? `No number that begins with ${digits.slice(0, i).join('')} counts, so nothing is cut off here. All ${old} badges go on in nine ways, and 9 have one digit: ${count}.` : `${old > 1 ? `${many(old - 1, 'badge')} may go on with all nine digits, badge ${digits.slice(0, i).join('')} with ${sign} of them.` : `Badge 1 may go on with ${sign} digits.`} The 9 with one digit come on top: ${old} · 9 + ${sign} = ${count} badges up to ${front}.`
          yield draw(stopped ? ['full', 'count'] : 'count', say, i, stopped ? digits[i - 1] : last, stopped ? {} : same ? (digit ? { pair: [[0, digit - 1]] } : {}) : { now: [[0, digit]] }, { now: [[0, i]], pair: [[1, i]], good: [[2, i]] })
          if (same) stopped = true
          last = digit
        }
        yield draw('end', `All digits are read. ${count === 1 ? '1 badge goes' : `${count} badges go`} up to ${n}.`, size, last, {}, { good: [[2, size - 1]] })
        return count
      },
      code: {
        python: `
def count_badges(n):
    count, last, stopped = 0, 0, False           #@ begin
    for digit in map(int, str(n)):
        if stopped:
            sign = 9                             #@ full
        elif digit < last:
            sign = digit + 1                     #@ below
        else:
            sign = digit                         #@ above
            stopped = digit == last
        count = count * 9 + sign                 #@ count
        last = digit
    return count                                 #@ end
`,
        js: `
function countBadges(n) {
  let count = 0, last = 0, stopped = false;      //@ begin
  for (const digit of [...String(n)].map(Number)) {
    let sign;
    if (stopped) {
      sign = 9;                                  //@ full
    } else if (digit < last) {
      sign = digit + 1;                          //@ below
    } else {
      sign = digit;                              //@ above
      stopped = digit === last;
    }
    count = count * 9 + sign;                    //@ count
    last = digit;
  }
  return count;                                  //@ end
}
`,
        java: `
class Solution {
  static long countBadges(long n) {
    long count = 0;                              //@ begin
    int last = 0;
    boolean stopped = false;
    for (char c : Long.toString(n).toCharArray()) {
      int digit = c - '0', sign;
      if (stopped) {
        sign = 9;                                //@ full
      } else if (digit < last) {
        sign = digit + 1;                        //@ below
      } else {
        sign = digit;                            //@ above
        stopped = digit == last;
      }
      count = count * 9 + sign;                  //@ count
      last = digit;
    }
    return count;                                //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

long long countBadges(long long n) {
  long long count = 0;                           //@ begin
  int last = 0;
  bool stopped = false;
  for (char c : to_string(n)) {
    int digit = c - '0', sign;
    if (stopped) {
      sign = 9;                                  //@ full
    } else if (digit < last) {
      sign = digit + 1;                          //@ below
    } else {
      sign = digit;                              //@ above
      stopped = digit == last;
    }
    count = count * 9 + sign;                    //@ count
    last = digit;
  }
  return count;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Allows no digit twice, wherever it stands',
      js: `
function countBadges(n) {
  let count = 0;
  for (let number = 1; number <= Math.min(n, 1000000); number++) {
    const text = String(number);
    if (new Set(text).size === text.length) count++;
  }
  return count;
}
`,
    },
    {
      name: 'Goes on along n behind two equal digits',
      js: `
function countBadges(n) {
  let count = 0, last = 0;
  for (const digit of [...String(n)].map(Number)) {
    count = count * 9 + (digit < last ? digit + 1 : digit);
    last = digit;
  }
  return count;
}
`,
    },
    {
      name: 'Leaves out n itself',
      js: `
function countBadges(n) {
  let count = 0;
  for (let number = 1; number < Math.min(n, 1000000); number++) {
    if (!/(.)\\1/.test(String(number))) count++;
  }
  return count;
}
`,
    },
    {
      name: 'Counts only the numbers with as many digits as n',
      js: `
function countBadges(n) {
  let count = 0;
  const first = 10 ** (String(n).length - 1);
  for (let number = first; number <= Math.min(n, first + 1000000); number++) {
    if (!/(.)\\1/.test(String(number))) count++;
  }
  return count;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forbidding a digit that comes back later', text: 'Only neighbours have to differ. 121 and 3,535 are fine. A set of all digits used so far is too strict here, the last digit is all you need.', wrong: 'Allows no digit twice, wherever it stands', shows: { n: 101 } },
    { title: 'Following n behind two equal digits', text: 'If `n` is 2,447, no number that begins with 244 counts. The path along `n` ends at the second 4. Whoever goes on adds numbers such as 2,441, which do not fit.', wrong: 'Goes on along n behind two equal digits', shows: { n: 445 } },
    { title: 'Forgetting n itself', text: 'All smaller numbers leave the path somewhere and are counted there. `n` never leaves it. If its own digits are fine, it has to be added at the end.', wrong: 'Leaves out n itself', shows: { n: 54 } },
    { title: 'Taking zeros at the front for digits', text: 'If you write 7 as 0007, the zeros at the front stand side by side. They are not part of the number. As long as nothing but zeros has come, no last digit is there yet.' },
  ],
  questions: [
    { q: 'What does it mean that a number is free?', a: 'At some place it has a smaller digit than `n`. So it is smaller than `n`, and nothing that follows can change that. Before this place you have to look at `n` for each digit, afterwards only at the rule.' },
    { q: 'How do I count between two numbers a and b?', a: 'Count up to b, count up to a − 1, and subtract. What is left are the numbers from a to b. This works for all questions of this kind, so a function that counts from the bottom is enough.' },
    { q: 'What if neighbours must differ by at least 2?', a: 'Then a 0 allows eight digits after it and a 5 only seven. The trick with the nine signs no longer works. In the way with the memory you only change the line that skips a digit.' },
    { q: 'Why is a remembered answer only used for free questions?', a: 'On the limit the answer depends on the digits of `n` that follow. But each place is reached on the limit just once, so there is nothing to look up. All other questions at this place share the same few answers.' },
    { q: 'How many such numbers have exactly k digits?', a: 'Nine choices for the first digit, since 0 is out, and nine for each further one, since the digit before is out. That is 9ᵏ: 9, 81, 729 and so on.' },
  ],
  related: ['numbers-with-all-digits-different', 'numbers-with-a-given-digit-sum', 'k-th-number-in-dictionary-order', 'ways-to-read-digits-as-letters'],
}
