const small = (n) => [...`${n}`].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join('')
const power = (n) => (n === 1 ? 'x' : `x${small(n)}`)
const times = (n) => (n === 1 ? '1 multiplication' : `${n} multiplications`)
const listed = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const MADE = { type: 'row', label: 'exponents made so far', index: false }
const DOUBLED = { type: 'row', label: 'from here on only doubling', index: false }
// The search of the last approach, for the wrong answer that asks it about the half
const SEARCH = `
function shortest(n) {
  const powers = [1];
  function reach(left) {
    const last = powers[powers.length - 1];
    if (last === n) return true;
    if (left === 0) return false;
    const least = Math.max(last + 1, Math.ceil(n / 2 ** (left - 1)));
    for (let i = powers.length - 1; i >= 0 && 2 * powers[i] >= least; i--) {
      for (let j = i; j >= 0 && powers[i] + powers[j] >= least; j--) {
        if (powers[i] + powers[j] > n) continue;
        powers.push(powers[i] + powers[j]);
        if (reach(left - 1)) return true;
        powers.pop();
      }
    }
    return false;
  }
  let limit = 0;
  while (!reach(limit)) limit++;
  return limit;
}
`

export default {
  rank: 18013,
  title: 'Shortest way to a power',
  known: ['addition chains'],
  also: ['addition chain', 'fewest multiplications for x to the n', 'iterative deepening'],
  level: 'hard',
  sections: ['numbers'],
  parts: { backtracking: 'recursion', numbers: 'powers-and-sequences' },
  tags: ['backtracking', 'recursion', 'maths'],
  topics: [],
  about: 'Each multiplication takes two powers of x that are there already. How few of them lead from x to the power you want?',

  task: [
    'A slow machine works with very long numbers. Adding costs it nothing, but each multiplication takes a minute. It holds the number x and needs x to the power of `n`.',
    'Each multiplication takes two powers of x that are there already, or one of them twice, and makes a new one. Every result is kept and may be used as often as you like. There is no division.',
    'Return the fewest multiplications with which x to the power of `n` can be made.',
  ],
  call: {
    name: 'fewestMultiplications',
    takes: { n: { type: 'int', label: 'Exponent', min: 1, max: 500, most: 160 } },
    gives: 'int',
  },
  examples: [
    { in: { n: 27 }, out: 6, why: 'x², x³, x⁶, x⁹, x¹⁸ and x²⁷. Halving the exponent again and again takes seven: x², x³, x⁶, x¹², x¹³, x²⁶, x²⁷.' },
    { in: { n: 32 }, out: 5, why: 'Multiply each result by itself: x², x⁴, x⁸, x¹⁶, x³². Nothing grows faster than that.' },
    { in: { n: 14 }, out: 5, why: 'For example x², x³, x⁶, x⁷ and x¹⁴. Here halving finds a shortest way as well: it is not always wrong.' },
  ],
  limits: [
    { is: 'Exponents from 1 to 500', so: 'None of them needs more than 12 multiplications. But for 383 there are more than a billion ways to begin, and nearly all lead nowhere.' },
  ],
  hints: [
    'When two powers are multiplied, their exponents are added. So begin with the number 1, always add two numbers you have, and try to get to n.',
    'You need not think of an order: every number may be larger than all before it. Try to get along with 1 addition, then with 2, then with 3, and so on.',
    'Your largest number is 9, three additions are left, and you want to reach 100. Is it worth trying anything at all?',
  ],
  asks: {
    views: { powers: { type: 'row', label: 'powers that are there', index: false } },
    *steps() {
      const draw = (say, list, tone = {}) => ({ say, powers: { cells: list.map(power), tone } })
      yield draw('The machine holds x and needs x²⁷. Each multiplication takes two powers that are there.', [1], { now: [0] })
      yield draw('x times x is x², and x² times x is x³. The exponents are added: 2 + 1 = 3.', [1, 2, 3], { pair: [0, 1], now: [2] })
      yield draw('x⁷ cannot be next. No two of these exponents add up to 7.', [1, 2, 3, 7], { bad: [3] })
      yield draw('Halving 27 and rounding down gives 13, then 6, 3 and 1. Back up again, this way takes 7 multiplications.', [1, 2, 3, 6, 12, 13, 26, 27])
      yield draw('Over x⁹ it takes only 6, and nobody can do it with 5. Return 6, the number alone.', [1, 2, 3, 6, 9, 18, 27], { good: [6] })
    },
  },
  hidden: [
    { name: 'Nothing to do', in: { n: 1 }, breaks: 'Beginning to count at 1. The power x is there already, so no multiplication is needed.' },
    { name: 'One multiplication', in: { n: 2 }, breaks: 'Allowing one multiplication more than needed. x times x is x² already, and one doubling gets exactly there.', catches: ['Gives up when doubling just gets there'] },
    { name: 'One doubling after the other', in: { n: 64 }, breaks: 'Giving up when doubling ends exactly at n. That is no reason to stop: 64 is reached with 6 doublings, just in time.', catches: ['Gives up when doubling just gets there'] },
    { name: 'One less than a power of two', in: { n: 31 }, breaks: 'Halving the exponent. For 31 that takes 8 multiplications, and 7 are enough.', catches: ['Halves the exponent'] },
    { name: 'A prime number', in: { n: 23 }, breaks: 'Building 23 from its factors, or from 22 and one more. That takes 7. The way 1, 2, 3, 5, 10, 20, 23 takes 6.', catches: ['Uses the best numbers for the factors', 'Halves the exponent'] },
    { name: 'Two rows for one number', in: { n: 154 }, breaks: 'Keeping a single row of powers for each exponent. The one that is best for a part is not always the one that 154 needs: 9 are enough, and it seems to take 10.', catches: ['Keeps one row for each exponent'] },
    { name: 'Two rows for a prime number', make: () => ({ n: 233 }), want: () => 10, breaks: 'The same with a number that has no factors. 10 are enough, and with one kept row for each exponent it seems to take 11.', catches: ['Keeps one row for each exponent'], near: ['every-row: python'] },
    { name: 'Not more than its half', make: () => ({ n: 382 }), want: () => 11, breaks: 'Believing that an even exponent takes one more than its half. 191 takes 11, and 382 takes 11 as well.', catches: ['Takes the half and one more', 'Keeps one row for each exponent', 'every-row: python'], near: ['every-row: js, java, cpp'] },
    { name: 'The first one with twelve', make: () => ({ n: 379 }), want: () => 12, breaks: 'Following every row to its end. Of all exponents that take 12 multiplications this is the smallest.', catches: ['every-row', 'Halves the exponent'] },
    { name: 'The most work', make: () => ({ n: 383 }), want: () => 12, breaks: 'Going on with rows that come too late even if they only double from there. Without that look ahead there are 1.76 billion calls.', catches: ['every-row', 'Halves the exponent'] },
    { name: 'The largest exponent', make: () => ({ n: 500 }), breaks: 'Doubling as long as it fits, and then adding what is missing. 500 is 256 + 128 + 64 + 32 + 16 + 4, which takes 13 in all.', catches: ['Halves the exponent', 'every-row: python'], near: ['every-row: js, java, cpp'] },
  ],
  random: (r) => ({ n: r.chance(0.3) ? r.pick([15, 23, 27, 30, 31, 43, 46, 47, 59, 60]) : r.int(1, 64) }),

  approaches: [
    {
      id: 'every-row',
      name: 'Every rising row, with a limit that grows',
      time: 'O((r!)²)', space: 'O(r)',
      cost: 'r is the answer. With i numbers in the row there are at most i² pairs to add, so a row of r additions has at most (r!)² ways. For n = 383 that really means 1.76 billion calls.',
      idea: [
        'Only exponents matter, and multiplying adds them. So look for a row of numbers that begins with 1 and ends with n, in which each one is the sum of two earlier ones, or of one and itself.',
        'How long may the row get? Nobody knows at the beginning. So allow no addition, then 1, then 2, and try all rows of that length. The first limit with which n is reached is the answer.',
        'Each new number is larger than all before it. That saves trying the same numbers in another order.',
      ],
      right: 'A sum is larger than both numbers in it. So the numbers of any plan can be sorted, and every one still stands behind the two it is made of. That is why rising rows are enough. All rows with fewer additions were tried before, so the first limit that works is the smallest.',
      use: 'As the plain version of the idea, for exponents up to about 150.',
      views: { powers: MADE },
      *steps({ n }) {
        const draw = (at, say, vars, powers, tone = {}) => ({ at, say, vars, powers: { cells: [...powers], tone } })
        yield draw('begin', `Only exponents count, and multiplying adds them. Begin with 1. The row has to end with ${n}.`, {}, [1], { now: [0] })
        for (let limit = 0; ; limit++) {
          const powers = [1], seen = []
          let far = [1], found = null
          const reach = (left) => {
            const last = powers.at(-1)
            if (last > far.at(-1)) far = [...powers]
            if (last === n) { found = [...powers]; return true }
            if (left === 0) { seen.push([...powers]); return false }
            for (let i = powers.length - 1; i >= 0 && 2 * powers[i] > last; i--) for (let j = i; j >= 0 && powers[i] + powers[j] > last; j--) {
              const next = powers[i] + powers[j]
              if (next > n) continue
              powers.push(next)
              if (reach(left - 1)) return true
              powers.pop()
            }
            return false
          }
          reach(limit)
          if (found) {
            yield draw(['limit', ...(limit ? ['make'] : []), 'there'], limit ? `With ${times(limit)} one of the rows ends with ${n}: ${listed(found)}.` : 'The row begins with 1, and that is n already.', { limit }, found, { good: [found.length - 1] })
            yield draw('end', `Fewer were not enough, all those rows were tried before. Return ${limit}.`, { limit }, found, { good: found.map((_, i) => i) })
            return limit
          }
          if (limit > 2) yield draw(['limit', 'make'], `With ${times(limit)} there are ${seen.length.toLocaleString('en-US')} ways to add, and the largest number they reach is ${far.at(-1)}.${limit === 3 ? ` None reaches ${n}.` : ''}`, { limit }, far, { bad: [far.length - 1] })
          else for (const row of limit ? seen : [[1]]) yield draw(['limit', ...(limit ? ['make'] : [])], limit ? `With ${times(limit)}: ${listed(row)}. ${row === seen[0] ? `That is not ${n}.` : 'Another row, not far enough either.'}` : `Without a multiplication there is only 1, and that is not ${n}.`, { limit }, row, { bad: [row.length - 1] })
        }
      },
      code: {
        python: `
def fewest_multiplications(n):
    powers = [1]                                          #@ begin

    def reach(left):
        last = powers[-1]
        if last == n:
            return True                                   #@ there
        if left == 0:
            return False
        for i in range(len(powers) - 1, -1, -1):
            for j in range(i, -1, -1):
                product = powers[i] + powers[j]
                if product <= last:
                    break
                if product <= n:
                    powers.append(product)                #@ make
                    if reach(left - 1):
                        return True
                    powers.pop()
        return False

    limit = 0
    while not reach(limit):                               #@ limit
        limit += 1
    return limit                                          #@ end
`,
        js: `
function fewestMultiplications(n) {
  const powers = [1];                                     //@ begin

  function reach(left) {
    const last = powers[powers.length - 1];
    if (last === n) return true;                          //@ there
    if (left === 0) return false;
    for (let i = powers.length - 1; i >= 0; i--) {
      for (let j = i; j >= 0; j--) {
        const product = powers[i] + powers[j];
        if (product <= last) break;
        if (product > n) continue;
        powers.push(product);                             //@ make
        if (reach(left - 1)) return true;
        powers.pop();
      }
    }
    return false;
  }

  let limit = 0;
  while (!reach(limit)) limit++;                          //@ limit
  return limit;                                           //@ end
}
`,
        java: `
class Solution {
  static int[] powers;
  static int n;

  // size powers are there, and left multiplications
  static boolean reach(int size, int left) {
    int last = powers[size - 1];
    if (last == n) return true;                           //@ there
    if (left == 0) return false;
    for (int i = size - 1; i >= 0; i--) {
      for (int j = i; j >= 0; j--) {
        int product = powers[i] + powers[j];
        if (product <= last) break;
        if (product > n) continue;
        powers[size] = product;                           //@ make
        if (reach(size + 1, left - 1)) return true;
      }
    }
    return false;
  }

  static int fewestMultiplications(int exponent) {
    n = exponent;
    powers = new int[50];
    powers[0] = 1;                                        //@ begin
    int limit = 0;
    while (!reach(1, limit)) limit++;                     //@ limit
    return limit;                                         //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> powers;
int n;

bool reach(int left) {
  int last = powers.back();
  if (last == n) return true;                             //@ there
  if (left == 0) return false;
  for (int i = powers.size() - 1; i >= 0; i--) {
    for (int j = i; j >= 0; j--) {
      int product = powers[i] + powers[j];
      if (product <= last) break;
      if (product > n) continue;
      powers.push_back(product);                          //@ make
      if (reach(left - 1)) return true;
      powers.pop_back();
    }
  }
  return false;
}

int fewestMultiplications(int exponent) {
  n = exponent;
  powers = {1};                                           //@ begin
  int limit = 0;
  while (!reach(limit)) limit++;                          //@ limit
  return limit;                                           //@ end
}
`,
      },
    },
    {
      id: 'look-ahead',
      name: 'Give up when even doubling comes too late',
      time: 'O((r!)²)', space: 'O(r)',
      cost: 'The bound in the worst case stays the same, but little of it is left. For n = 383, which takes the most calls of all exponents up to 500, there are 186,036 instead of 1.76 billion.',
      idea: [
        'The search is the same: a rising row, and a limit that grows by 1. But now ask before each new number whether it can still get to n in time.',
        'Nothing grows faster than adding the largest number to itself. With 3 additions left after it, a number can become 8 times as large at most. If that is below n, neither it nor any smaller one has to be tried.',
        'So there is a least size for the next number: n divided by 2 for each addition that comes after it, rounded up. When the last addition is next, this is n itself, and the search becomes a look whether two numbers add up to n.',
      ],
      right: 'The largest number of a row at most doubles with each addition. Whoever skips a number that is too small even for that skips only rows that cannot reach n within this limit. All other rows are still tried, and the limits come in rising order. So the first one that works is the fewest.',
      use: 'Whenever the fewest steps are wanted and there is a simple bound for how far one can still get. Allow one step more each time, and turn back as soon as the bound says no.',
      views: { powers: MADE, doubled: DOUBLED },
      *steps({ n }) {
        const HEAD = 30, events = []
        let first = 0
        while (2 ** first < n) first++
        for (let limit = first, done = false; !done; limit++) {
          const powers = [1]
          const reach = (left, from) => {
            const last = powers.at(-1), least = left ? Math.max(last + 1, Math.ceil(n / 2 ** (left - 1))) : 0
            const event = { limit, left, least, powers: [...powers], from, dead: last !== n }
            events.push(event)
            if (last === n) return true
            if (left === 0) return false
            for (let i = powers.length - 1; i >= 0 && 2 * powers[i] >= least; i--) for (let j = i; j >= 0 && powers[i] + powers[j] >= least; j--) {
              const product = powers[i] + powers[j]
              if (product > n) continue
              event.dead = false
              powers.push(product)
              if (reach(left - 1, [i, j])) return true
              powers.pop()
            }
            return false
          }
          done = reach(limit, null)
        }
        const answer = events.at(-1).limit
        const ahead = (from, left) => Array.from({ length: left + 1 }, (_, i) => from * 2 ** i)
        const draw = (at, say, vars, powers, tone, line, end) => ({ at, say, vars, powers: { cells: [...powers], tone }, doubled: { cells: line, tone: end } })
        const reached = (line) => ({ [line.at(-1) < n ? 'bad' : 'kept']: [line.length - 1] })
        if (first) yield draw(['begin', 'limit'], `The row begins with 1 and has to end with ${n}. ${first === 1 ? 'Without an addition it stays 1' : `With ${first - 1} ${first === 2 ? 'addition' : 'additions'} it gets to ${2 ** (first - 1)} at most, by doubling alone`}. Too far from ${n}.`, { limit: first - 1 }, [1], { now: [0] }, ahead(1, first - 1), { bad: [first - 1] })
        // Numbers that are tried in the same place and lead nowhere stand in one step together.
        const twin = (k) => { const a = events[k - 1], b = events[k]; return !!(a?.dead && b?.dead && a.from && b.from && a.powers.length === b.powers.length) }
        for (const [k, e] of events.entries()) {
          if (events.length > HEAD + 2 && k >= HEAD && k < events.length - 1) continue
          if (twin(k)) {
            if (twin(k + 1) && !(events.length > HEAD + 2 && k === HEAD - 1)) continue
            let begin = k
            while (twin(begin)) begin--
            const others = [...new Set(events.slice(begin + 1, k + 1).map((x) => x.powers.at(-1)))], line = ahead(e.powers.at(-1), e.left)
            yield draw(['back', 'make', ...(e.left ? ['least'] : [])], `Instead of ${events[begin].powers.at(-1)} ${others.length === 1 ? `there is ${others[0]}` : `there are ${listed(others)}`}. ${e.left === 0 ? 'But no addition is left.' : e.left === 1 ? `One addition more does not make ${n} either.` : 'The next number comes too late there as well.'}`, { left: e.left }, e.powers, { bad: [e.powers.length - 1] }, line, reached(line))
            continue
          }
          const { powers, left, least, from, dead } = e, last = powers.at(-1), before = events[k - 1], line = ahead(last, left)
          const skipped = events.length > HEAD + 2 && k === events.length - 1 ? `It goes on like this for ${events.length - 1 - HEAD} more numbers. Then: ` : ''
          if (last === n) { yield draw(from ? ['make', 'there'] : ['begin', 'limit', 'there'], `${skipped}${from ? `${powers[from[0]]} + ${powers[from[1]]} = ${n}. The row is complete with ${times(answer)}.` : 'The row begins with 1, and that is n already.'}`, {}, powers, { good: [powers.length - 1], ...(from && { pair: [...new Set(from)] }) }, [n], { good: [0] }); continue }
          if (!from) { yield draw(['limit', 'least'], `Now allow ${e.limit}. Doubling alone gets to ${line.at(-1)}, so it can work. The first number has to be at least ${least}.`, { limit: e.limit, left }, powers, { now: [0] }, line, reached(line)); continue }
          const back = before.powers.length >= powers.length, sum = `${powers[from[0]]} + ${powers[from[1]]} = ${last}`
          const start = back ? `Back at ${listed(powers.slice(0, -1))}: now ${sum}` : sum
          const rest = left === 0 ? 'No addition is left.'
            : left === 1 ? `One addition is left, and no two of these make ${n}.`
              : dead ? `The next one would have to be ${least} or more, and that cannot be made.`
                : `The next one has to be ${least} or more: with ${least - 1} it ends at ${(least - 1) * 2 ** (left - 1)}.`
          const line2 = ahead(last, left)
          yield draw([...(back ? ['back'] : []), 'make', ...(left ? ['least'] : [])], `${start}. ${left > 1 && !dead && least === last + 1 ? `Doubling from there gets to ${line2.at(-1)}, enough for ${n}.` : rest}`, { left }, powers, { now: [powers.length - 1], pair: [...new Set(from)] }, line2, reached(line2))
        }
        yield draw('end', answer ? `${times(answer - 1)[0].toUpperCase()}${times(answer - 1).slice(1)} did not do. Return ${answer}.` : 'Nothing has to be multiplied. Return 0.', { limit: answer }, events.at(-1).powers, { good: events.at(-1).powers.map((_, i) => i) }, [n], { good: [0] })
        return answer
      },
      code: {
        python: `
def fewest_multiplications(n):
    powers = [1]                                          #@ begin

    def reach(left):
        last = powers[-1]
        if last == n:
            return True                                   #@ there
        if left == 0:
            return False
        growth = 2 ** (left - 1)                          #@ least
        least = max(last + 1, (n + growth - 1) // growth)   #@ least
        for i in range(len(powers) - 1, -1, -1):
            for j in range(i, -1, -1):
                product = powers[i] + powers[j]
                if product < least:
                    break
                if product <= n:
                    powers.append(product)                #@ make
                    if reach(left - 1):
                        return True
                    powers.pop()                          #@ back
        return False

    limit = 0
    while not reach(limit):                               #@ limit
        limit += 1
    return limit                                          #@ end
`,
        js: `
function fewestMultiplications(n) {
  const powers = [1];                                     //@ begin

  function reach(left) {
    const last = powers[powers.length - 1];
    if (last === n) return true;                          //@ there
    if (left === 0) return false;
    const growth = 2 ** (left - 1);                       //@ least
    const least = Math.max(last + 1, Math.ceil(n / growth));   //@ least
    for (let i = powers.length - 1; i >= 0; i--) {
      for (let j = i; j >= 0; j--) {
        const product = powers[i] + powers[j];
        if (product < least) break;
        if (product > n) continue;
        powers.push(product);                             //@ make
        if (reach(left - 1)) return true;
        powers.pop();                                     //@ back
      }
    }
    return false;
  }

  let limit = 0;
  while (!reach(limit)) limit++;                          //@ limit
  return limit;                                           //@ end
}
`,
        java: `
class Solution {
  static int[] powers;
  static int n;

  // size powers are there, and left multiplications
  static boolean reach(int size, int left) {
    int last = powers[size - 1];
    if (last == n) return true;                           //@ there
    if (left == 0) return false;
    int growth = 1 << (left - 1);                         //@ least
    int least = Math.max(last + 1, (n + growth - 1) / growth);   //@ least
    for (int i = size - 1; i >= 0; i--) {
      for (int j = i; j >= 0; j--) {
        int product = powers[i] + powers[j];
        if (product < least) break;
        if (product > n) continue;
        powers[size] = product;                           //@ make
        if (reach(size + 1, left - 1)) return true;
        powers[size] = 0;                                 //@ back
      }
    }
    return false;
  }

  static int fewestMultiplications(int exponent) {
    n = exponent;
    powers = new int[50];
    powers[0] = 1;                                        //@ begin
    int limit = 0;
    while (!reach(1, limit)) limit++;                     //@ limit
    return limit;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> powers;
int n;

bool reach(int left) {
  int last = powers.back();
  if (last == n) return true;                             //@ there
  if (left == 0) return false;
  int growth = 1 << (left - 1);                           //@ least
  int least = max(last + 1, (n + growth - 1) / growth);   //@ least
  for (int i = powers.size() - 1; i >= 0; i--) {
    for (int j = i; j >= 0; j--) {
      int product = powers[i] + powers[j];
      if (product < least) break;
      if (product > n) continue;
      powers.push_back(product);                          //@ make
      if (reach(left - 1)) return true;
      powers.pop_back();                                  //@ back
    }
  }
  return false;
}

int fewestMultiplications(int exponent) {
  n = exponent;
  powers = {1};                                           //@ begin
  int limit = 0;
  while (!reach(limit)) limit++;                          //@ limit
  return limit;                                           //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Halves the exponent',
      js: `
function fewestMultiplications(n) {
  let count = 0;
  while (n > 1) {
    count += n % 2 === 0 ? 1 : 2;
    n = Math.floor(n / 2);
  }
  return count;
}
`,
    },
    {
      name: 'Uses the best numbers for the factors',
      js: `
function fewestMultiplications(n) {
  const fewest = [0, 0];
  for (let e = 2; e <= n; e++) {
    fewest[e] = fewest[e - 1] + 1;
    for (let d = 2; d * d <= e; d++) {
      if (e % d === 0) fewest[e] = Math.min(fewest[e], fewest[d] + fewest[e / d]);
    }
  }
  return fewest[n];
}
`,
    },
    {
      name: 'Keeps one row for each exponent',
      js: `
function fewestMultiplications(n) {
  const rows = new Map([[1, [1]]]);
  for (const [last, row] of rows) {
    if (last === n) return row.length - 1;
    for (const other of row) {
      const sum = last + other;
      if (sum <= n && !rows.has(sum)) rows.set(sum, [...row, sum]);
    }
  }
}
`,
    },
    {
      name: 'Gives up when doubling just gets there',
      js: `
function fewestMultiplications(n) {
  const powers = [1];
  function reach(left) {
    const last = powers[powers.length - 1];
    if (last === n) return true;
    if (last * 2 ** left <= n) return false;
    for (let i = powers.length - 1; i >= 0; i--) {
      for (let j = i; j >= 0 && powers[i] + powers[j] > last; j--) {
        if (powers[i] + powers[j] > n) continue;
        powers.push(powers[i] + powers[j]);
        if (reach(left - 1)) return true;
        powers.pop();
      }
    }
    return false;
  }
  let limit = 0;
  while (!reach(limit)) limit++;
  return limit;
}
`,
    },
    {
      name: 'Takes the half and one more',
      why: 'Up to 500 there is one single even exponent that takes no more than its half, and that is 382.',
      js: `${SEARCH}
function fewestMultiplications(n) {
  return n % 2 === 0 ? fewestMultiplications(n / 2) + 1 : shortest(n);
}
`,
    },
  ],
  mistakes: [
    { title: 'Halving looks best, but it is not', text: 'Halving needs few multiplications and no search, which is why computers do it. But it uses each power only once or twice. A detour over a number that helps several times can be shorter, as 3 does on the way to 30.', wrong: 'Halves the exponent', shows: { n: 30 } },
    { title: 'Adding up the best numbers of two parts', text: 'For 46 you might add what 2 takes and what 23 takes, or take 45 and one more. But a row for one part has more numbers in it than the last, and all of them can help with the other part.', wrong: 'Uses the best numbers for the factors', shows: { n: 46 } },
    { title: 'One best row for each exponent', text: 'Many exponents have several shortest rows. Which one is useful depends on what comes next. Whoever keeps only the first one misses 154 and a dozen others up to 500.', wrong: 'Keeps one row for each exponent', shows: { n: 154 } },
    { title: 'Turning back one step too early', text: 'If doubling in every step that is left ends exactly at n, there is still a way. Only a result below n is a reason to give up.', wrong: 'Gives up when doubling just gets there', shows: { n: 8 } },
  ],
  questions: [
    { q: 'Is it enough to use the newest power in each multiplication?', a: 'Up to 12,508 it is, so here as well. That saves about half of the calls. It is no law, though: 12,509 is the first exponent for which every shortest row has a step without the newest number.' },
    { q: 'Why not a table, as for the fewest coins?', a: 'Because the best number for an exponent says nothing about which other powers are there at that moment. What matters is the whole set of powers, and there are far too many sets for a table.' },
    { q: 'Why does the limit grow step by step? Isn\'t the early work done again and again?', a: 'It is, but the search with the next limit takes several times as long, so the repeated part is small. In return the first row that is found is a shortest one, and only one row has to be kept in memory.' },
    { q: 'Do computers look for the shortest row when they raise to a power?', a: 'Usually not. Halving takes at most twice as many multiplications and no search. A short row pays off when the same exponent is used millions of times, as in some encryption methods.' },
  ],
  related: ['power-by-halving', 'fewest-steps-down-to-one', 'slide-fifteen-tiles-into-order'],
}
