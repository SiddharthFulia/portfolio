const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const add = (xs) => xs.reduce((a, b) => a + b, 0)
const digitsOf = (n) => [...String(n)].map(Number)
const sumOf = (x) => add(digitsOf(x))
const many = (n, one) => (n === 1 ? `1 ${one}` : `${n} ${one}s`)
const written = (x) => `${digitsOf(x).join(' + ')}${x > 9 ? ` = ${sumOf(x)}` : ''}`
// ways[k][t]: in how many ways k digits add up to t
const waysOf = (rows, lucky) => {
  const ways = [range(0, lucky + 1).map((t) => (t ? 0 : 1))]
  while (ways.length < rows) { const above = ways.at(-1); ways.push(above.map((_, t) => add(above.slice(Math.max(0, t - 9), t + 1)))) }
  return ways
}
const some = (xs) => (xs.length > 4 ? `${xs[0]} to ${xs.at(-1)}` : spoken(xs, 'or'))

export default {
  rank: 527,
  title: 'Numbers with a given digit sum',
  known: ['digit dynamic programming', 'digit sum'],
  also: ['count of integers', 'count numbers whose digits add up to s', 'digit dp with sum'],
  level: 'medium',
  tags: ['dynamic programming', 'digit by digit', 'counting', 'prefix sums'],
  topics: [],
  about: 'Tickets carry the numbers from 1 to n. Count those whose digits add up to the lucky number, also when n has 16 digits.',

  task: [
    'At a village fair the tickets carry the numbers from 1 to `n`. In the evening somebody draws the number `lucky`. A ticket wins if its digits add up to exactly this number. With `lucky` = 8 the tickets 8, 17, 125 and 305 win.',
    'The digits are added up once. 89 gives 17 and stays 17. Return how many tickets win.',
  ],
  call: {
    name: 'countWinners',
    takes: {
      n: { type: 'long', label: 'Last ticket n', min: 1, max: 1000000000000000, most: 9999 },
      lucky: { type: 'int', label: 'Lucky number', min: 1, max: 135, most: 12 },
    },
    gives: 'long',
  },
  examples: [
    { in: { n: 352, lucky: 8 }, out: 30, why: '9 tickets below 100 win, 8 from 100 to 199, 7 from 200 to 299, and then 305, 314, 323, 332, 341 and 350.' },
    { in: { n: 60, lucky: 12 }, out: 3, why: '39, 48 and 57. One digit alone cannot make 12, so at least 3 has to come from the first one.' },
    { in: { n: 38, lucky: 12 }, out: 0, why: 'The first ticket with the sum 12 would be 39, and it was not sold.' },
    { in: { n: 71, lucky: 8 }, out: 8, why: '8, 17, 26, 35, 44, 53, 62 and the last ticket, 71.' },
  ],
  limits: [
    { is: 'n from 1 to 1,000,000,000,000,000', so: 'Nobody can test so many tickets. But a ticket has at most 16 digits.' },
    { is: 'The lucky number is from 1 to 135', so: 'Fifteen nines make 135. So a table with one column for each sum stays small.' },
  ],
  hints: [
    'Write a ticket from the left. After 1 and 4, what do you still have to know about these two digits? And what after 3 and 2?',
    'Ask a smaller question: in how many ways can k digits, zeros included, add up to t? Look at the first of these digits.',
    'If the first digit is smaller than the one of `n`, all others are free. Which cells of your table belong to the first digits 0, 1 and 2?',
  ],
  asks: {
    views: { ticket: { type: 'row', label: 'the digits on a ticket', index: false } },
    *steps({ n, lucky }) {
      const draw = (say, x, tone) => ({ say, ticket: { cells: String(x), tone: { [tone]: range(0, String(x).length) } } })
      yield draw(`Tickets 1 to ${n} are sold, and the lucky number is ${lucky}. 125 wins, because 1 + 2 + 5 is 8.`, 125, 'good')
      yield draw('305 wins as well: 3 + 0 + 5 is 8 too. The order of the digits and zeros between them do not matter.', 305, 'good')
      yield draw('8 is a ticket with one digit, and it wins.', 8, 'good')
      yield draw('89 does not win. 8 + 9 is 17. The digits of 17 make 8 again, but nobody adds a second time.', 89, 'bad')
      yield draw(`The last ticket is ${n}. ${written(n)}, so this one does not win.`, n, 'bad')
      yield draw('In all 30 tickets win. Return this number, not the tickets.', 350, 'good')
    },
  },
  hidden: [
    { name: 'The first ticket wins', in: { n: 1, lucky: 1 }, breaks: 'Code that leaves out the last ticket.', catches: ['Leaves out the last ticket'] },
    { name: 'Only powers of ten', in: { n: 1000, lucky: 1 }, breaks: 'Code that adds the digits up again until one digit is left.', catches: ['Adds the digits up again until one digit is left', 'Leaves out the last ticket'] },
    { name: 'The last ticket wins', in: { n: 4305, lucky: 12 }, breaks: 'Code that lets a digit be larger than 9.', catches: ['Lets a digit be larger than 9', 'Adds the digits up again until one digit is left', 'Leaves out the last ticket'] },
    { name: 'One digit is too small', in: { n: 9, lucky: 10 }, breaks: 'Code that counts the last ticket without looking at its sum.', catches: ['Counts the last ticket without looking at its sum'] },
    { name: 'The largest sum of three digits', in: { n: 999, lucky: 27 }, breaks: 'Code that leaves out the last ticket, or that lets a digit be larger than 9.', catches: ['Lets a digit be larger than 9', 'Adds the digits up again until one digit is left', 'Leaves out the last ticket'] },
    { name: 'Two digits, more than nine', in: { n: 99, lucky: 11 }, breaks: 'Code that counts the last ticket without looking at its sum, or that adds the digits up again until one digit is left.', catches: ['Lets a digit be larger than 9', 'Adds the digits up again until one digit is left', 'Counts the last ticket without looking at its sum'] },
    { name: 'The first digit is already too much', in: { n: 9100, lucky: 6 }, breaks: 'Code that counts the last ticket without looking at its sum, or that adds the digits up again until one digit is left.', catches: ['Adds the digits up again until one digit is left', 'Counts the last ticket without looking at its sum'] },
    { name: 'Zeros inside n', in: { n: 3004, lucky: 7 }, breaks: 'Code that leaves out the last ticket, or that adds the digits up again until one digit is left.', catches: ['Adds the digits up again until one digit is left', 'Leaves out the last ticket'] },
    { name: 'Six digits, a sum in the middle', in: { n: 654321, lucky: 25 }, breaks: 'Code that lets a digit be larger than 9, or that counts the last ticket without looking at its sum.', catches: ['Lets a digit be larger than 9', 'Adds the digits up again until one digit is left', 'Counts the last ticket without looking at its sum'] },
    { name: 'Random, size 1,000,000,000,000,000', size: 1000000000000000, make: 'random', breaks: 'Ways that are right but too slow. “Test every ticket” runs out of time here.', catches: ['test-every-ticket', 'Lets a digit be larger than 9', 'Adds the digits up again until one digit is left', 'Leaves out the last ticket', 'Counts the last ticket without looking at its sum'] },
    { name: 'Hardest, size 1,000,000,000,000,000', size: 1000000000000000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Test every ticket” runs out of time here.', catches: ['test-every-ticket', 'Lets a digit be larger than 9', 'Leaves out the last ticket'] },
  ],
  random: (r, n) => {
    if (n) { const last = r.int(Math.ceil(n * 0.7), n); return { n: last, lucky: r.int(4, 5) * String(last).length } }
    return { n: r.int(1, r.pick([99, 999, 9999])), lucky: r.int(1, 12) }
  },
  worst: (n) => ({ n, lucky: 9 * (String(n).length - 1) }),

  approaches: [
    {
      id: 'test-every-ticket',
      name: 'Test every ticket',
      time: 'O(n · d)', space: 'O(1)',
      cost: 'd is the number of digits of n. Each of the n tickets has up to d digits to add up. A million tickets are done at once, 10¹⁵ take months.',
      growth: false,
      idea: [
        'Go through the tickets from 1 to `n`. For each one add up its digits: the last digit is the rest after dividing by 10, and the division leaves the others.',
        'Count the tickets whose sum is the lucky number.',
      ],
      right: 'Every ticket is tested exactly once, by the very rule of the draw. Nothing has to be thought out, so nothing can be missed.',
      use: 'For up to some million tickets, and to check the table. The picture shows how regular the winners are: at most one in every ten, and mostly nine apart.',
      views: { ticket: { type: 'row', label: 'the ticket that is tested', index: false }, tens: { type: 'grid', label: 'last digit of the winner in each ten' } },
      *steps({ n, lucky }) {
        const rows = [], wins = (x) => sumOf(x) === lucky
        let count = 0
        const draw = (at, say, x, tone, marks = {}, soFar = count) => ({ at, say, vars: { count: soFar }, ticket: { cells: String(x), tone: { [tone]: range(0, String(x).length) } }, tens: { rows: rows.length ? rows.slice(-5) : [Array(10).fill('')], top: range(0, 10).map((t) => `${t}_`), tone: marks } })
        yield draw('each', `Add up the digits of every ticket from 1 to ${n}. ${lucky} is wanted.`, 1, 'now')
        const odd = [17, 23, 12, 10].find((x) => x <= n && !wins(x))
        if (odd) yield draw('add', `For example ${odd}: ${written(odd)}. That is not ${lucky}, so it does not win.`, odd, 'bad', {}, range(1, odd).filter(wins).length)
        for (let h = 0; h * 100 <= n; h++) {
          const from = h * 100, to = Math.min(n, from + 99), found = range(Math.max(1, from), to + 1).filter(wins), cells = range(0, 10).map((t) => { const x = found.find((y) => Math.floor((y % 100) / 10) === t); return x === undefined ? '' : x % 10 })
          rows.push(cells); count += found.length
          const line = Math.min(rows.length, 5) - 1, shown = found.length > 4 ? `${found.slice(0, 3).join(', ')} and so on up to ${found.at(-1)}` : spoken(found)
          yield draw(found.length ? ['add', 'count'] : 'add', found.length ? `${Math.max(1, from)} to ${to}: ${shown}. ${many(found.length, 'winner')}${h ? `, ${count} so far` : ', at most one in every ten'}.` : `${Math.max(1, from)} to ${to}: no winner.`, found.at(-1) ?? to, found.length ? 'good' : 'bad', { good: cells.flatMap((c, t) => (c === '' ? [] : [[line, t]])) })
        }
        yield draw('end', `All tickets are tested. ${many(count, 'ticket')} ${count === 1 ? 'wins' : 'win'}.`, n, 'kept')
        return count
      },
      code: {
        python: `
def count_winners(n, lucky):
    count = 0
    for ticket in range(1, n + 1):               #@ each
        total, rest = 0, ticket
        while rest > 0:
            total += rest % 10                   #@ add
            rest //= 10
        if total == lucky:
            count += 1                           #@ count
    return count                                 #@ end
`,
        js: `
function countWinners(n, lucky) {
  let count = 0;
  for (let ticket = 1; ticket <= n; ticket++) {  //@ each
    let total = 0, rest = ticket;
    while (rest > 0) {
      const digit = rest % 10;
      total += digit;                            //@ add
      rest = (rest - digit) / 10;
    }
    if (total === lucky) count++;                //@ count
  }
  return count;                                  //@ end
}
`,
        java: `
class Solution {
  static long countWinners(long n, int lucky) {
    long count = 0;
    for (long ticket = 1; ticket <= n; ticket++) {   //@ each
      int total = 0;
      for (long rest = ticket; rest > 0; rest /= 10) {
        total += rest % 10;                      //@ add
      }
      if (total == lucky) count++;               //@ count
    }
    return count;                                //@ end
  }
}
`,
        cpp: `
long long countWinners(long long n, int lucky) {
  long long count = 0;
  for (long long ticket = 1; ticket <= n; ticket++) {   //@ each
    int total = 0;
    for (long long rest = ticket; rest > 0; rest /= 10) {
      total += rest % 10;                        //@ add
    }
    if (total == lucky) count++;                 //@ count
  }
  return count;                                  //@ end
}
`,
      },
    },
    {
      id: 'only-the-missing-sum',
      name: 'Remember only what is still missing',
      time: 'O(10 · d · s)', space: 'O(d · s)',
      cost: 'd is the number of digits of n and s the lucky number. The table has d rows with s + 1 cells, and each cell adds up at most ten others. For the largest input these are 16 · 136 cells.',
      growth: false,
      idea: [
        'Write a ticket from the left. After 1 and 4, 3 is missing to 8. After 3 and 2 it is 3 as well. For the digits that follow, both beginnings are the same. So it is enough to know how many digits are left and which sum they still have to make.',
        'Make a table of that: `ways[k][t]` says in how many ways `k` digits add up to `t`. The first of the `k` digits takes 0 to 9 of it, the others have to make the rest. That is a run of up to ten cells in the row above.',
        'Then go along `n`. At each place all smaller digits leave the others free, so their counts are ready in the table. They stand side by side again. After that write the digit of `n` itself and go on.',
      ],
      right: 'Whether a beginning can still win depends only on its sum, not on the digits that made it. So one cell serves all beginnings with the same sum. And every ticket smaller than `n` has a first place at which its digit is below the one of `n`. It is counted there and nowhere else. `n` itself is looked at in the end.',
      use: 'Whenever a rule about digits can be told by one small number: their sum, the rest after a division, how many sevens there are. This number becomes the column of the table.',
      views: { begin: { type: 'set', label: 'beginnings that are looked at' }, ways: { type: 'grid', label: 'ways: digits left (row), missing sum (column)' } },
      *steps({ n, lucky }) {
        const digits = digitsOf(n), size = digits.length, full = waysOf(size, lucky), ways = full.map((r) => r.map(() => '')), top = range(0, lucky + 1), left = range(0, size)
        let count = 0, missing = lucky
        const draw = (at, say, begin, tone = {}, vars = {}) => ({ at, say, vars, ...(begin && { begin }), ways: { rows: ways, top, left, tone } })
        const so = Math.min(5, lucky - 1), pairs = size < 3 ? [] : range(0, digits[0] * 10 + digits[1]).filter((x) => Math.floor(x / 10) + (x % 10) === so).map((x) => String(x).padStart(2, '0') + '_'.repeat(size - 2))
        if (pairs.length > 1) yield draw('cell', `The beginnings ${pairs.length > 4 ? `${pairs[0]} to ${pairs.at(-1)}` : spoken(pairs)} have the sum ${so} so far. All of them still miss ${lucky - so}, with ${many(size - 2, 'digit')} to go. One cell is enough for all.`, { cells: pairs, tone: { pair: pairs } }, { now: [[size - 2, lucky - so]] })
        ways[0] = full[0]
        yield draw('none', 'Row 0: no digit is left. If nothing is missing, the ticket is finished, and that is 1 way. If something is missing, it is too late.', undefined, { good: [[0, 0]] })
        for (let k = 1; k < size; k++) {
          const from = Math.max(0, lucky - 9), run = range(from, lucky + 1)
          if (k > 1) {
            ways[k] = ways[k].map((_, t) => (t === lucky ? full[k][t] : ''))
            yield draw('cell', `${k} digits for ${lucky}: the first takes ${lucky > 9 ? '0 to 9' : `0 to ${lucky}`}, the other${k > 2 ? 's have' : ' has'} to make the rest. So add up these ${run.length} cells: ${full[k][lucky]}.`, undefined, { good: [[k, lucky]], pair: run.map((t) => [k - 1, t]) })
          }
          ways[k] = full[k]
          yield draw('cell', k === 1 ? `Row 1: one digit makes every sum up to ${Math.min(9, lucky)} in exactly one way${lucky > 9 ? ', and a larger one not at all' : ''}.` : `All cells of row ${k} are made this way, each out of a run of cells above it.`, undefined, { good: top.filter((t) => full[k][t]).map((t) => [k, t]) })
        }
        for (const [i, limit] of digits.entries()) {
          const front = digits.slice(0, i).join(''), k = size - 1 - i, lead = i ? `${front} is written, ${missing} ${missing === 1 ? 'is' : 'are'} missing. ` : ''
          const smaller = range(0, limit), fit = smaller.filter((d) => d <= missing), rests = fit.map((d) => missing - d), got = rests.map((t) => full[k][t]), names = smaller.map((d) => front + d + '_'.repeat(k)), sum = add(got)
          count += sum
          const free = `the ${k > 1 ? `other ${k} are` : 'last one is'} free`
          yield draw('read', limit && !k ? `${i ? `${front} is written, ${missing ? `${missing} ${missing === 1 ? 'is' : 'are'}` : 'nothing is'} missing. ` : ''}The last digit has to stay below the ${limit} of n. ${fit.at(-1) === missing ? `Only ${missing} fits: 1 ticket` : `${some(smaller)} ${smaller.length > 1 ? 'are all' : 'is'} too small: no ticket`}.` : limit ? `${lead}${i ? 'Next digit' : 'First digit'} ${some(smaller)}: below the ${limit} of n, so ${free}. ${fit.length > 1 ? `Missing are ${some(rests)}` : `Only 0 fits, missing ${rests[0]}`}: ${got.length > 1 && got.length < 5 ? `${got.join(' + ')} = ${sum}` : many(sum, 'ticket')}.` : `${lead}The next digit of n is 0. No digit is smaller, so no ticket leaves n here.`, { cells: names, tone: { good: names.filter((_, d) => d <= missing), gone: names.filter((_, d) => d > missing) } }, { good: rests.map((t) => [k, t]) }, { count, missing })
          missing -= limit
          if (missing < 0) {
            yield draw('over', `${i < size - 1 ? 'The beginning ' : ''}${front}${limit} has the sum ${lucky - missing}, more than ${lucky}. ${i < size - 1 ? 'Nothing that begins like n can win any more' : 'So the last ticket does not win'}.`, { cells: [front + limit + '_'.repeat(k)], tone: { bad: [front + limit + '_'.repeat(k)] } }, {}, { count, missing })
            break
          }
        }
        if (missing >= 0) { if (!missing) count++; yield draw('last', missing ? `${n} is written, but ${missing} ${missing === 1 ? 'is' : 'are'} still missing. The last ticket does not win.` : `${n} is written, and nothing is missing. The last ticket wins too.`, { cells: [n], tone: { [missing ? 'bad' : 'good']: [n] } }, {}, { count, missing }) }
        yield draw(missing < 0 ? 'over' : 'last', `Add up what left the path along n${missing ? '' : ', and n itself'}: ${many(count, 'ticket')} ${count === 1 ? 'wins' : 'win'}.`, undefined, {}, { count })
        return count
      },
      code: {
        python: `
def count_winners(n, lucky):
    digits = [int(c) for c in str(n)]
    ways = [[1] + [0] * lucky]                   #@ none
    for _ in digits[1:]:
        above = ways[-1]
        ways.append([sum(above[max(0, t - 9):t + 1]) for t in range(lucky + 1)])   #@ cell

    count, missing = 0, lucky
    for place, limit in enumerate(digits):
        free = ways[len(digits) - 1 - place]
        for digit in range(min(limit, missing + 1)):
            count += free[missing - digit]       #@ read
        missing -= limit
        if missing < 0:
            return count                         #@ over
    return count + (missing == 0)                #@ last
`,
        js: `
function countWinners(n, lucky) {
  const digits = [...String(n)].map(Number), size = digits.length;
  const ways = digits.map(() => new Array(lucky + 1).fill(0));
  ways[0][0] = 1;                                //@ none
  for (let k = 1; k < size; k++) {
    for (let t = 0; t <= lucky; t++) {
      for (let digit = 0; digit <= 9 && digit <= t; digit++) {
        ways[k][t] += ways[k - 1][t - digit];    //@ cell
      }
    }
  }
  let count = 0, missing = lucky;
  for (let place = 0; place < size; place++) {
    const free = ways[size - 1 - place], limit = digits[place];
    for (let digit = 0; digit < limit && digit <= missing; digit++) {
      count += free[missing - digit];            //@ read
    }
    missing -= limit;
    if (missing < 0) return count;               //@ over
  }
  return missing === 0 ? count + 1 : count;      //@ last
}
`,
        java: `
class Solution {
  static long countWinners(long n, int lucky) {
    String digits = Long.toString(n);
    int size = digits.length();
    long[][] ways = new long[size][lucky + 1];
    ways[0][0] = 1;                              //@ none
    for (int k = 1; k < size; k++) {
      for (int t = 0; t <= lucky; t++) {
        for (int digit = 0; digit <= 9 && digit <= t; digit++) {
          ways[k][t] += ways[k - 1][t - digit];  //@ cell
        }
      }
    }
    long count = 0;
    int missing = lucky;
    for (int place = 0; place < size; place++) {
      int limit = digits.charAt(place) - '0';
      for (int digit = 0; digit < limit && digit <= missing; digit++) {
        count += ways[size - 1 - place][missing - digit];   //@ read
      }
      missing -= limit;
      if (missing < 0) return count;             //@ over
    }
    return missing == 0 ? count + 1 : count;     //@ last
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

long long countWinners(long long n, int lucky) {
  string digits = to_string(n);
  int size = digits.size();
  vector<vector<long long>> ways(size, vector<long long>(lucky + 1, 0));
  ways[0][0] = 1;                                //@ none
  for (int k = 1; k < size; k++) {
    for (int t = 0; t <= lucky; t++) {
      for (int digit = 0; digit <= 9 && digit <= t; digit++) {
        ways[k][t] += ways[k - 1][t - digit];    //@ cell
      }
    }
  }
  long long count = 0;
  int missing = lucky;
  for (int place = 0; place < size; place++) {
    int limit = digits[place] - '0';
    for (int digit = 0; digit < limit && digit <= missing; digit++) {
      count += ways[size - 1 - place][missing - digit];   //@ read
    }
    missing -= limit;
    if (missing < 0) return count;               //@ over
  }
  return missing == 0 ? count + 1 : count;       //@ last
}
`,
      },
    },
    {
      id: 'running-totals',
      name: 'Keep running totals, so each run is one step',
      time: 'O(d · s)', space: 'O(d · s)',
      cost: 'd is the number of digits of n and s the lucky number. Every cell of the table takes one addition and one subtraction, and every digit of n one subtraction.',
      growth: false,
      idea: [
        'In the table everything is a run of neighbouring cells: ten of them for each new cell, and at each place of `n` as many as its digit says. Such runs can be added up in one step, if the table holds running totals.',
        'So let `upTo[k][t]` say in how many ways `k` digits make at most `t`. The cells from `a` to `b` together are then the total up to `b` minus the total up to `a − 1`.',
        'A new cell is the one to its left, plus the run of ten cells that ends above it: the total above minus the total ten places further left. If there is no cell ten places to the left, nothing is taken off.',
      ],
      right: 'The total up to `t` holds everything up to `t − 1` and the ways that make exactly `t`. For these the first digit is 0 to 9, so the other digits make `t`, `t − 1` and so on down to `t − 9`. The total up to `t` minus the total up to `t − 10` holds exactly these ten sums. So each cell is the same as before, only added up once from the left.',
      use: 'When many limits or many lucky numbers are asked for, or when the signs are not 0 to 9 but 0 to some thousand. Then ten cells become a thousand, and the running totals still need one step.',
      views: { digits: { type: 'row', label: 'n', index: false }, upTo: { type: 'grid', label: 'ways to make at most this sum (column)' } },
      *steps({ n, lucky }) {
        const digits = digitsOf(n), size = digits.length, totals = waysOf(size, lucky).map((r) => { let s = 0; return r.map((x) => (s += x)) }), upTo = totals.map((r) => r.map(() => '')), top = range(0, lucky + 1), left = range(0, size)
        let count = 0, missing = lucky
        const draw = (at, say, i, tone = {}, vars = {}) => ({ at, say, vars, digits: { cells: digits, tone: i < 0 ? {} : { kept: range(0, i), ...(i < size && { now: [i] }) } }, upTo: { rows: upTo, top, left, tone } })
        upTo[0] = totals[0]
        yield draw('none', 'A cell now says in how many ways the digits left make at most the sum above it. With no digit left the sum is 0, and that is at most anything: 1 way.', -1, { good: top.map((t) => [0, t]) })
        for (let k = 1; k < size; k++) {
          const t = Math.min(lucky, 4), above = totals[k - 1][t]
          upTo[k] = totals[k].map((x, i) => (i <= t ? x : ''))
          yield draw('cell', t ? `Row ${k}, at most ${t}: the ${totals[k][t - 1]} ways on the left make less. For exactly ${t}, add the whole run above it, which is ${above}. ${totals[k][t - 1]} + ${above} = ${totals[k][t]}.` : `Row ${k}, at most 0: only zeros, 1 way.`, -1, { good: [[k, t]], pair: [[k - 1, t], ...(t ? [[k, t - 1]] : [])] })
          upTo[k] = totals[k]
          yield draw('cell', lucky < 10 ? k === 1 ? 'So it goes on to the end of row 1. Nothing has to be taken off, because no sum here is larger than one digit can be.' : `So it goes on to the end of row ${k}. Every cell is made of two others, not of a whole run.` : `For ${lucky} the first digit takes at most 9. So take off the ${totals[k - 1][lucky - 10]} ten places to the left: ${totals[k][lucky - 1]} + ${totals[k - 1][lucky]} − ${totals[k - 1][lucky - 10]} = ${totals[k][lucky]}.`, -1, lucky < 10 ? { good: top.map((x) => [k, x]) } : { good: [[k, lucky]], pair: [[k, lucky - 1], [k - 1, lucky]], bad: [[k - 1, lucky - 10]] })
        }
        for (const [i, limit] of digits.entries()) {
          const front = digits.slice(0, i).join(''), k = size - 1 - i, low = missing - limit, whole = totals[k][missing], cut = low < 0 ? 0 : totals[k][low], sum = limit ? whole - cut : 0, from = Math.max(0, low + 1)
          count += sum
          const lead = i ? `After ${front}, ${missing} ${missing === 1 ? 'is' : 'are'} missing. ` : ''
          yield draw('read', limit && !k ? `${i ? `After ${front}, ${missing ? `${missing} ${missing === 1 ? 'is' : 'are'}` : 'nothing is'} missing. ` : ''}The last digit has to stay below ${limit}. ${low < 0 ? `${missing} does: ${whole} − 0 = 1` : `${missing} does not: ${whole} − ${cut} = 0`}.` : limit ? `${lead}A digit below ${limit} leaves ${from === missing ? missing : `${from} to ${missing}`} for the ${k > 1 ? `other ${k}` : 'last one'}. ${low < 0 ? `That is everything up to ${missing}: ${whole}` : `Up to ${missing} there are ${whole} ways, up to ${low} only ${cut}: ${whole} − ${cut} = ${sum}`}.` : `${lead}No digit is below 0, so nothing is counted here.`, i, limit ? { good: [[k, missing]], ...(low >= 0 && { bad: [[k, low]] }) } : {}, { count, missing })
          missing = low
          if (missing < 0) break
        }
        if (missing === 0) count++
        yield draw(missing < 0 ? 'over' : 'last', `${missing < 0 ? `The digits of n go past ${lucky} here, so the way along n ends` : missing ? `n itself makes only ${lucky - missing} and does not win` : 'n itself wins too, count it'}. ${many(count, 'ticket')} ${count === 1 ? 'wins' : 'win'}.`, size, {}, { count })
        return count
      },
      code: {
        python: `
def count_winners(n, lucky):
    digits = [int(c) for c in str(n)]
    up_to = [[1] * (lucky + 1)]                  #@ none
    for _ in digits[1:]:
        above, row, total = up_to[-1], [], 0
        for t in range(lucky + 1):
            total += above[t] - (above[t - 10] if t >= 10 else 0)   #@ cell
            row.append(total)
        up_to.append(row)

    count, missing = 0, lucky
    for place, limit in enumerate(digits):
        free, low = up_to[len(digits) - 1 - place], missing - limit
        count += free[missing] - (free[low] if low >= 0 else 0)   #@ read
        missing = low
        if missing < 0:
            return count                         #@ over
    return count + (missing == 0)                #@ last
`,
        js: `
function countWinners(n, lucky) {
  const digits = [...String(n)].map(Number);
  const upTo = [new Array(lucky + 1).fill(1)];   //@ none
  for (let k = 1; k < digits.length; k++) {
    const above = upTo[k - 1], row = [];
    let total = 0;
    for (let t = 0; t <= lucky; t++) {
      total += above[t] - (t >= 10 ? above[t - 10] : 0);   //@ cell
      row.push(total);
    }
    upTo.push(row);
  }
  let count = 0, missing = lucky;
  for (let place = 0; place < digits.length; place++) {
    const free = upTo[digits.length - 1 - place], low = missing - digits[place];
    count += free[missing] - (low >= 0 ? free[low] : 0);   //@ read
    missing = low;
    if (missing < 0) return count;               //@ over
  }
  return missing === 0 ? count + 1 : count;      //@ last
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long countWinners(long n, int lucky) {
    String digits = Long.toString(n);
    int size = digits.length();
    long[][] upTo = new long[size][lucky + 1];
    Arrays.fill(upTo[0], 1);                     //@ none
    for (int k = 1; k < size; k++) {
      long total = 0;
      for (int t = 0; t <= lucky; t++) {
        total += upTo[k - 1][t] - (t >= 10 ? upTo[k - 1][t - 10] : 0);   //@ cell
        upTo[k][t] = total;
      }
    }
    long count = 0;
    int missing = lucky;
    for (int place = 0; place < size; place++) {
      long[] free = upTo[size - 1 - place];
      int low = missing - (digits.charAt(place) - '0');
      count += free[missing] - (low >= 0 ? free[low] : 0);   //@ read
      missing = low;
      if (missing < 0) return count;             //@ over
    }
    return missing == 0 ? count + 1 : count;     //@ last
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

long long countWinners(long long n, int lucky) {
  string digits = to_string(n);
  int size = digits.size();
  vector<vector<long long>> upTo(size, vector<long long>(lucky + 1, 1));   //@ none
  for (int k = 1; k < size; k++) {
    long long total = 0;
    for (int t = 0; t <= lucky; t++) {
      total += upTo[k - 1][t] - (t >= 10 ? upTo[k - 1][t - 10] : 0);   //@ cell
      upTo[k][t] = total;
    }
  }
  long long count = 0;
  int missing = lucky;
  for (int place = 0; place < size; place++) {
    const auto& free = upTo[size - 1 - place];
    int low = missing - (digits[place] - '0');
    count += free[missing] - (low >= 0 ? free[low] : 0);   //@ read
    missing = low;
    if (missing < 0) return count;               //@ over
  }
  return missing == 0 ? count + 1 : count;       //@ last
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets a digit be larger than 9',
      js: `
function countWinners(n, lucky) {
  const digits = [...String(n)].map(Number), size = digits.length;
  const ways = digits.map(() => new Array(lucky + 1).fill(0));
  ways[0][0] = 1;
  for (let k = 1; k < size; k++) {
    for (let t = 0; t <= lucky; t++) ways[k][t] = (t ? ways[k][t - 1] : 0) + ways[k - 1][t];
  }
  let count = 0, missing = lucky;
  for (let place = 0; place < size; place++) {
    for (let digit = 0; digit < digits[place] && digit <= missing; digit++) count += ways[size - 1 - place][missing - digit];
    missing -= digits[place];
    if (missing < 0) return count;
  }
  return missing === 0 ? count + 1 : count;
}
`,
    },
    {
      name: 'Adds the digits up again until one digit is left',
      js: `
function countWinners(n, lucky) {
  let count = 0;
  for (let ticket = 1; ticket <= Math.min(n, 1000000); ticket++) {
    let total = ticket;
    while (total > lucky && total > 9) total = [...String(total)].reduce((a, c) => a + Number(c), 0);
    if (total === lucky) count++;
  }
  return count;
}
`,
    },
    {
      name: 'Leaves out the last ticket',
      js: `
function countWinners(n, lucky) {
  let count = 0;
  for (let ticket = 1; ticket < Math.min(n, 1000000); ticket++) {
    if ([...String(ticket)].reduce((a, c) => a + Number(c), 0) === lucky) count++;
  }
  return count;
}
`,
    },
    {
      name: 'Counts the last ticket without looking at its sum',
      js: `
function countWinners(n, lucky) {
  let count = 1;
  for (let ticket = 1; ticket < Math.min(n, 1000000); ticket++) {
    if ([...String(ticket)].reduce((a, c) => a + Number(c), 0) === lucky) count++;
  }
  return count;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting that a digit ends at 9', text: 'Up to a lucky number of 9 it does not show. With 12, one digit cannot do it alone. A cell may add up only ten cells of the row above, not all of them to the left.', wrong: 'Lets a digit be larger than 9', shows: { n: 30, lucky: 11 } },
    { title: 'Adding up the sum once more', text: 'Some know the trick of adding digits until one is left. Here the sum is taken once. 89 has the sum 17 and wins only if 17 was drawn.', wrong: 'Adds the digits up again until one digit is left', shows: { n: 100, lucky: 8 } },
    { title: 'Not looking at the last ticket on its own', text: 'The table counts the tickets that are smaller than `n`. `n` itself follows the path to its end. It wins only if exactly nothing is missing there.', wrong: 'Counts the last ticket without looking at its sum', shows: { n: 30, lucky: 5 } },
    { title: 'Stopping one ticket too early', text: 'The tickets go up to `n`, and `n` was sold too. If its digits make the lucky number, it has to be counted.', wrong: 'Leaves out the last ticket', shows: { n: 44, lucky: 8 } },
  ],
  questions: [
    { q: 'Why do the winners mostly stand nine apart?', a: 'From 17 to 26 the tens digit grows by 1 and the last digit falls by 1. That makes 10 − 1 = 9, and the sum stays the same. A number and its digit sum also leave the same rest when divided by 9, so winners can only be 9, 18, 27 and so on apart.' },
    { q: 'Why may a ticket in the table begin with zeros?', a: 'A 0 at the front changes no sum. 008 is the ticket 8, and it has the same digit sum. So tickets with fewer digits need no care of their own, they are counted with the first digit 0.' },
    { q: 'What if the sum only has to be divisible by 7?', a: 'Then remember the rest of the sum when divided by 7 instead of the sum. The table gets seven columns, however long the numbers are.' },
    { q: 'Which lucky number has the most winners?', a: 'The one in the middle. With k digits that is about 4.5 · k, because each digit is 4.5 on average. Towards 0 and towards 9 · k there are fewer and fewer, and equally many on both sides.' },
    { q: 'How do I find the winners themselves?', a: 'Go along the same table from the left and choose at each place only digits whose cell is not 0. So no choice leads to a dead end, and the winners come out in rising order.' },
  ],
  related: ['count-numbers-without-equal-neighbours', 'does-the-digit-square-sum-reach-one', 'ways-to-pay-an-amount'],
}
