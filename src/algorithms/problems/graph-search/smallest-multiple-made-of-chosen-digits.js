const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const some = (k, one) => (k === 1 ? `1 ${one}` : `${k} ${one}s`)
const inOrder = (xs) => [...xs].sort((a, b) => a - b)
const short = (text) => (text.length > 5 ? `…${text.slice(-3)}` : text)

// The best way with one line changed, for the wrong answers
const changed = ({ allowed = '[...digits].sort((a, b) => a - b)', first = 'd > 0', take = 'queue[at++]', more = 'at < queue.length', again = 'allowed' }) => `
function smallestMultiple(m, digits) {
  const allowed = ${allowed}, text = new Map(), queue = [];
  let at = 0;
  const reach = (rest, number) => { if (!text.has(rest)) { text.set(rest, number); queue.push(rest); } };
  for (const d of allowed) if (${first}) reach(d % m, String(d));
  while (${more} && !text.has(0)) {
    const rest = ${take};
    for (const d of ${again}) reach((10 * rest + d) % m, text.get(rest) + d);
  }
  return text.get(0) ?? '';
}
`

export default {
  rank: 15013,
  title: 'Smallest multiple made of chosen digits',
  known: ['breadth-first search over remainders'],
  also: ['smallest multiple with given digits', 'multiple of n using only certain digits', 'number with zeros and ones divisible by n', 'repunit'],
  level: 'hard',
  sections: ['number-theory', 'shortest-paths'],
  parts: { 'graph-search': 'states-as-points', 'number-theory': 'modular-arithmetic' },
  tags: ['breadth-first search', 'remainders', 'graph', 'queue'],
  topics: ['graph-traversal', 'queues', 'graphs'],
  about: 'A sign painter has stencils for a few digits only. Which is the smallest number they can write that is a multiple of a given one?',

  task: [
    'A sign painter has lost most of her stencils. The list `digits` holds the digits that are left. She can use each of them as often as she likes.',
    'She wants to paint the smallest positive whole number that is a multiple of `m`, and it may contain only these digits. As usual, a number does not begin with a 0.',
    'The number can have thousands of digits, so return it as a text. If no multiple of `m` can be written with these digits, return an empty text.',
  ],
  call: {
    name: 'smallestMultiple',
    takes: {
      m: { type: 'int', label: 'Multiple of', min: 1, max: 100000, most: 10 },
      digits: { type: 'int[]', label: 'Digits that are left', min: 0, max: 9, least: 1, upTo: 10, most: 5 },
    },
    gives: 'string',
    valid: ({ digits }) => (new Set(digits).size < digits.length ? 'Each digit may be there only once.' : undefined),
  },
  examples: [
    { in: { m: 7, digits: [6, 0, 4] }, out: '406', why: '406 is 58 times 7. None of the smaller numbers 4, 6, 40, 44, 46, 60, 64, 66, 400 and 404 is a multiple of 7. The 0 does not count, as the number has to be positive.' },
    { in: { m: 10, digits: [5, 1, 2] }, out: '', why: 'Every multiple of 10 ends with a 0, and this stencil is lost.' },
    { in: { m: 9, digits: [1] }, out: '111111111', why: 'The sum of the digits has to be a multiple of 9, so it takes nine ones.' },
  ],
  limits: [
    { is: 'm from 1 to 100,000', so: 'There are at most 100,000 different remainders. The number itself can have up to 100,000 digits.' },
    { is: '1 to 10 different digits, in any order' },
  ],
  hints: [
    'Going through all multiples of `m` does not end if there is no answer. Build the numbers from the allowed digits instead, and look at what remains when you divide by `m`.',
    'Say a number has the remainder 5. What is the remainder after you write a 4 behind it? Do you have to know the number for that?',
    'Two numbers have the same remainder, one is smaller. Whatever you write behind them, the smaller one stays smaller. So how many numbers do you have to keep, and in which order should you build them?',
  ],
  asks: {
    views: { multiples: { type: 'row', label: 'multiples of 7' }, stencils: { type: 'row', label: 'stencils' } },
    *steps({ m, digits }) {
      const draw = (say, cells, tone = {}, lit = {}) => ({ say, multiples: { cells, tone }, stencils: { cells: digits, tone: lit } })
      yield draw('Only the digits 6, 0 and 4 are left. Which is the smallest multiple of 7 that they can write?', range(1, 8).map((k) => k * m))
      yield draw('7 and 14 do not work: there is no 7 and no 1. The same holds for the next ones.', range(1, 8).map((k) => k * m), { bad: range(0, 7) })
      yield draw('0 is a multiple of 7 as well, but the number has to be positive and may not begin with a 0.', [0, 7, 14], { bad: [0] }, { bad: [1] })
      yield draw('406 is 58 times 7, and it has only digits that are left. It is the first one, so the answer is “406”.', [385, 392, 399, 406], { bad: [0, 1, 2], good: [3] }, { good: [0, 1, 2] })
    },
  },
  hidden: [
    { name: 'Only a zero is left', in: { m: 1, digits: [0] }, breaks: 'Returning “0”. It is a multiple of everything, but it is not positive.', catches: ['Begins with a 0'] },
    { name: 'One digit does it', in: { m: 4, digits: [8] }, breaks: 'Writing at least two digits. 8 is a multiple of 4 as it stands.' },
    { name: 'The digits stand backwards', in: { m: 3, digits: [9, 6, 3] }, breaks: 'Taking the digits in the order of the list. All three are multiples of 3, and the smallest one is asked for.', catches: ['Takes the digits in the order of the list'] },
    { name: 'The same digit again and again', in: { m: 11, digits: [7, 0] }, breaks: 'Using each stencil only once. 70 is no multiple of 11, but 77 is.', catches: ['Uses each digit only once'] },
    { name: 'Odd digits, even number', in: { m: 6, digits: [1, 3, 5, 7, 9] }, breaks: 'Searching for ever. A multiple of 6 ends with an even digit, so there is none.' },
    { name: 'Longer than sixteen digits', in: { m: 23, digits: [3] }, breaks: 'Keeping the number itself. The answer has 22 digits, and a usual number type is no longer exact there.', catches: ['Works with the whole number'] },
    { name: 'Too long for 64 bits', in: { m: 49, digits: [1] }, breaks: 'Keeping the number in 64 bits. They hold 19 digits, and the answer has 42.', catches: ['Works with the whole number'] },
    { name: 'The deep way finds a longer one', in: { m: 28, digits: [2, 5] }, breaks: 'Going on with the newest number first. It finds 55,552, which is a multiple of 28 as well, but 252 is smaller.', catches: ['Goes on with the newest number'] },
    { name: 'The zero in the middle', in: { m: 101, digits: [1, 0] }, breaks: 'Leaving out the 0 completely. It may not stand in front, but 101 needs it in the middle.', catches: ['Begins with a 0'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Trying one multiple after the other. Only few of them have nothing but allowed digits.' },
    { name: 'Largest number, one digit is missing', size: 100000, make: (r, n) => ({ m: 10 * Math.max(1, Math.floor(n / 10)), digits: [9, 8, 7, 6, 5, 4, 3, 2, 1] }), want: () => '', breaks: 'Waiting for an answer that does not exist. All multiples of 100,000 end with a 0, and it is not allowed.' },
    { name: 'Largest number, zero and one', size: 100000, make: (r, n) => ({ m: 10 ** Math.floor(Math.log10(n)), digits: [1, 0] }), want: ({ m }) => String(m), breaks: 'Letting the search begin with a 0. Then the very first number is a hit, but the answer is 100,000 itself.', catches: ['Begins with a 0'] },
    { name: 'Only ones, nearly 100,000 of them', size: 99989, make: 'worst', want: ({ m }) => '1'.repeat(m - 1), breaks: 'Going through all remainders once for each digit of the answer. It has 99,988 digits, so that is billions of looks.', catches: ['one-round-per-digit', 'Works with the whole number'] },
    { name: 'A large prime and all digits', size: 99991, make: (r, n) => ({ m: n, digits: r.shuffle(range(0, 10)) }), want: ({ m }) => String(m), breaks: 'Using each stencil only once. All ten digits are there, so the answer is `m` itself, and 99,991 has the 9 four times.', catches: ['Begins with a 0', 'Uses each digit only once'] },
  ],
  random(r, n) {
    if (n) return { m: r.int(Math.max(1, n >> 1), n), digits: r.shuffle(range(0, 10)).slice(0, r.int(4, 6)) }
    return { m: r.int(1, 10), digits: r.shuffle(range(0, 10)).slice(0, r.pick([1, 2, 2, 3, 3, 4])) }
  },
  // A prime for which the ones only work after m - 1 digits, as near to n as possible
  worst(n) {
    const steps = (m) => { let rest = 10 % m, k = 1; while (rest !== 1 && k < m) { rest = (rest * 10) % m; k++ } return k }
    for (let m = n; m > 7; m--) if (m % 2 && m % 3 && m % 5 && steps(m) === m - 1) return { m, digits: [1] }
    return { m: 7, digits: [1] }
  },

  approaches: [
    {
      id: 'one-round-per-digit',
      name: 'How many digits are missing at least',
      time: 'O(m · d · length)', space: 'O(m)',
      growth: false,
      cost: 'Each round looks at all m remainders with each of the d digits, and there is one round for each digit of the answer. With nearly 100,000 digits that is billions of looks.',
      idea: [
        'For each remainder work out how many digits have to follow **at least** until the remainder is 0. For the remainder 0 nothing is missing. A remainder that gets to 0 with one more digit needs 1.',
        'Go on in rounds. In round k a remainder gets the number k if one more digit leads it to a remainder with k − 1. When a round finds nothing new, all others can never get to 0.',
        'Then write the number from the left. Take the smallest digit with which the fewest digits are missing afterwards, and go on like this until nothing is missing.',
      ],
      right: 'A shorter number is always smaller, so first the length has to be as small as possible. The table tells exactly which digits keep it so. Among these the smallest one is right at every place, because the leftmost place where two numbers of the same length differ decides which one is smaller.',
      use: 'When the answer is short, or if you want to know all numbers of the smallest length.',
      views: { missing: { type: 'grid', look: 'table', label: 'remainder, and how many digits are missing' }, number: { type: 'row', label: 'the number so far' } },
      *steps({ m, digits }) {
        const allowed = inOrder(digits), missing = Array(m).fill(Infinity), text = []
        const draw = (at, say, vars, tone = {}) => ({ at, say, vars, missing: { rows: [missing.map((k) => (k === Infinity ? null : k))], top: range(0, m), left: ['missing'], tone }, number: { cells: text.length ? [...text] : [null] } })
        missing[0] = 0
        yield draw('begin', `Remainder 0 means a multiple of ${m}, so nothing is missing there.`, {}, { now: [[0, 0]] })
        for (let round = 1; ; round++) {
          const fresh = range(0, m).filter((x) => missing[x] === Infinity && allowed.some((d) => missing[(10 * x + d) % m] === round - 1))
          fresh.forEach((x) => { missing[x] = round })
          const x = fresh[0], d = allowed.find((e) => x !== undefined && missing[(10 * x + e) % m] === round - 1)
          yield draw(['round', ...(fresh.length ? ['found'] : [])], fresh.length ? `Round ${round}: remainder ${x} and a ${d} make ${10 * x + d}, which gives ${(10 * x + d) % m}. So ${fresh.length > 1 ? `${list(fresh)} need` : `${x} needs`} ${some(round, 'more digit')}.` : `Round ${round}: no remainder is new. ${missing.includes(Infinity) ? 'The empty ones never get to 0.' : 'All have their number.'}`, { round }, { now: fresh.map((y) => [0, y]), pair: fresh.length ? [[0, (10 * x + d) % m]] : [] })
          if (!fresh.length) break
        }
        const starts = allowed.filter((d) => d > 0), least = Math.min(...starts.map((d) => missing[d % m]))
        if (least === Infinity) { yield draw(['length', 'none'], 'No allowed digit in front leads to 0. The answer is an empty text.', {}); return '' }
        let rest = 0
        for (let left = least; left >= 0; left--) {
          const d = allowed.find((e) => (e > 0 || left < least) && missing[(10 * rest + e) % m] === left), old = rest
          rest = (10 * rest + d) % m
          text.push(d)
          yield draw([...(left === least ? ['length'] : []), 'write'], left === least ? `In front ${starts.length > 1 ? `${list(starts)} can stand` : `only ${starts[0]} can stand`}. Take ${d}: remainder ${rest}, and ${left ? `${some(left, 'digit')} ${left > 1 ? 'are' : 'is'} missing` : 'nothing is missing'}. ${left ? 'No other start is better.' : ''}`.trim() : `Behind the remainder ${old} write ${d}: that gives ${10 * old + d}, so remainder ${rest}. ${left ? `Now ${left} ${left > 1 ? 'are' : 'is'} missing.` : 'The number is ready.'}`, { left }, { [left ? 'now' : 'good']: [[0, rest]] })
        }
        return text.join('')
      },
      code: {
        python: `
def smallest_multiple(m, digits):
    allowed = sorted(digits)
    missing = [-1] * m
    missing[0] = 0                               #@ begin
    open_ones, k = list(range(1, m)), 0          #@ begin
    while True:
        k += 1                                   #@ round
        later = []
        for rest in open_ones:
            for d in allowed:
                if missing[(10 * rest + d) % m] == k - 1:
                    missing[rest] = k            #@ found
                    break
            else:
                later.append(rest)
        if len(later) == len(open_ones):
            break
        open_ones = later

    starts = [missing[d % m] for d in allowed if d > 0 and missing[d % m] >= 0]    #@ length
    if not starts:
        return ''                                #@ none
    rest, text = 0, []
    for left in range(min(starts), -1, -1):
        for d in allowed:
            if (d > 0 or text) and missing[(10 * rest + d) % m] == left:
                rest = (10 * rest + d) % m       #@ write
                text.append(str(d))              #@ write
                break
    return ''.join(text)
`,
        js: `
function smallestMultiple(m, digits) {
  const allowed = [...digits].sort((a, b) => a - b);
  const missing = new Int32Array(m).fill(-1);
  missing[0] = 0;                                //@ begin
  for (let k = 1, more = true; more; k++) {
    more = false;                                //@ round
    for (let rest = 1; rest < m; rest++) {
      if (missing[rest] >= 0) continue;
      for (const d of allowed) {
        if (missing[(10 * rest + d) % m] !== k - 1) continue;
        missing[rest] = k;                       //@ found
        more = true;                             //@ found
        break;
      }
    }
  }

  const starts = allowed.filter((d) => d > 0 && missing[d % m] >= 0);    //@ length
  if (starts.length === 0) return '';            //@ none
  let rest = 0, left = Math.min(...starts.map((d) => missing[d % m]));
  const text = [];
  for (; left >= 0; left--) {
    for (const d of allowed) {
      if ((d === 0 && text.length === 0) || missing[(10 * rest + d) % m] !== left) continue;
      rest = (10 * rest + d) % m;                //@ write
      text.push(d);                              //@ write
      break;
    }
  }
  return text.join('');
}
`,
        java: `
import java.util.*;

class Solution {
  static String smallestMultiple(int m, int[] digits) {
    int[] allowed = digits.clone(), missing = new int[m];
    Arrays.sort(allowed);
    Arrays.fill(missing, -1);
    missing[0] = 0;                              //@ begin
    boolean more = true;
    for (int k = 1; more; k++) {
      more = false;                              //@ round
      for (int rest = 1; rest < m; rest++) {
        if (missing[rest] >= 0) continue;
        for (int d : allowed) {
          if (missing[(10 * rest + d) % m] != k - 1) continue;
          missing[rest] = k;                     //@ found
          more = true;                           //@ found
          break;
        }
      }
    }

    int left = m;
    for (int d : allowed) {
      if (d > 0 && missing[d % m] >= 0) left = Math.min(left, missing[d % m]);    //@ length
    }
    if (left == m) return "";                    //@ none
    int rest = 0;
    StringBuilder text = new StringBuilder();
    for (; left >= 0; left--) {
      for (int d : allowed) {
        if (d == 0 && text.length() == 0) continue;
        if (missing[(10 * rest + d) % m] != left) continue;
        rest = (10 * rest + d) % m;              //@ write
        text.append(d);                          //@ write
        break;
      }
    }
    return text.toString();
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

string smallestMultiple(int m, const vector<int>& digits) {
  vector<int> allowed = digits, missing(m, -1);
  sort(allowed.begin(), allowed.end());
  missing[0] = 0;                                //@ begin
  bool more = true;
  for (int k = 1; more; k++) {
    more = false;                                //@ round
    for (int rest = 1; rest < m; rest++) {
      if (missing[rest] >= 0) continue;
      for (int d : allowed) {
        if (missing[(10 * rest + d) % m] != k - 1) continue;
        missing[rest] = k;                       //@ found
        more = true;                             //@ found
        break;
      }
    }
  }

  int left = m, rest = 0;
  for (int d : allowed) {
    if (d > 0 && missing[d % m] >= 0) left = min(left, missing[d % m]);    //@ length
  }
  if (left == m) return "";                      //@ none
  string text;
  for (; left >= 0; left--) {
    for (int d : allowed) {
      if (d == 0 && text.empty()) continue;
      if (missing[(10 * rest + d) % m] != left) continue;
      rest = (10 * rest + d) % m;                //@ write
      text += char('0' + d);                     //@ write
      break;
    }
  }
  return text;
}
`,
      },
    },
    {
      id: 'walk-over-remainders',
      name: 'Remainders are points, digits are steps',
      time: 'O(m · d)', space: 'O(m)',
      growth: false,
      cost: 'Every remainder is taken from the queue once and tried with each of the d digits. For m = 100,000 and ten digits that is a million steps, however long the answer gets.',
      idea: [
        'To write a digit d behind a number with the remainder r gives the remainder of 10 · r + d. The number itself is not needed. So there are only m points, the **remainders**, and each allowed digit leads from one to another.',
        'Put the digits without the 0 into a queue, from small to large. Then always take the first one and write each allowed digit behind it, again from small to large. In this way the numbers are made **in the order of their size**.',
        'If a remainder turns up that is known already, drop the new number. Note for each remainder only from where it was reached and with which digit. When 0 turns up, go back along these notes and read the number.',
      ],
      right: 'The queue hands out shorter numbers first, and those of the same length from small to large. So the first number with some remainder is the smallest one with it. A later one with the same remainder can be dropped: whatever is written behind it, the same digits behind the smaller number give the same remainder and a smaller number. So the first time that 0 turns up it belongs to the smallest multiple.',
      use: 'For all questions about very long numbers that are made digit by digit and have to fulfil a rule about division.',
      views: { rests: { type: 'graph', directed: true, label: 'remainders, with the smallest number for each' }, queue: { type: 'queue', label: 'numbers in the queue' } },
      *steps({ m, digits }) {
        const allowed = inOrder(digits), number = new Map(), queue = [], edges = []
        const draw = (at, say, tone = {}, lit = {}, from = 0) => ({ at, say, vars: {}, rests: { nodes: range(0, m), edges: [...edges], tone, paths: lit, notes: Object.fromEntries([...number].map(([rest, text]) => [rest, short(text)])) }, queue: { cells: queue.slice(from, from + 6).map((rest) => short(number.get(rest))) } })
        const starts = allowed.filter((d) => d > 0), same = []
        for (const d of starts) if (number.has(d % m)) same.push(d); else { number.set(d % m, String(d)); queue.push(d % m) }
        yield draw(['first', ...(starts.length ? ['new'] : [])], starts.length ? `Numbers with one digit: ${list(starts)}. Their remainders are ${list(starts.map((d) => d % m))}.${same.length ? ` ${list(same)} ${same.length > 1 ? 'are' : 'is'} dropped, as a smaller one has the same.` : ''}` : 'The only digit is 0, and no number begins with it.', { now: [...number.keys()] })
        let i = 0
        for (; i < queue.length && !number.has(0); i++) {
          const rest = queue[i], text = number.get(rest), fresh = [], old = []
          for (const d of allowed) { const next = (10 * rest + d) % m; if (number.has(next)) old.push([next, d]); else { number.set(next, text + d); queue.push(next); if (next !== rest) edges.push([rest, next, d]); fresh.push([next, d]) } }
          const hit = fresh.some(([next]) => next === 0), tell = ([next, d]) => `${short(text + d)} has remainder ${next}`
          yield draw(['take', ...(fresh.length ? ['new'] : [])], `Take ${short(text)}. ${hit ? `${tell(fresh.find(([next]) => next === 0))}: found.` : `${fresh.length ? `New: ${fresh.map(tell).join(', ')}.` : ''}${old.length && fresh.length ? ' ' : ''}${old.length ? `Drop ${list(old.map(([, d]) => short(text + d)))}, ${old.length > 1 ? 'their remainders are' : 'its remainder is'} known.` : ''}`}`, { now: [rest], pair: fresh.map(([next]) => next).filter((x) => x !== 0), good: hit ? [0] : [] }, { now: fresh.map(([next]) => [rest, next]).filter(([x, y]) => x !== y) }, i + 1)
        }
        if (!number.has(0)) { yield draw('none', 'The queue is empty, and remainder 0 never turned up. The answer is an empty text.', {}, {}, i); return '' }
        const way = [0]
        for (let text = number.get(0).slice(0, -1); text; text = text.slice(0, -1)) way.unshift([...text].reduce((rest, d) => (10 * rest + Number(d)) % m, 0))
        yield draw('back', `Go back along the arrows from 0 to the start and read the digits: ${number.get(0)}.`, { good: way }, { good: way.slice(1).map((x, k) => [way[k], x]) }, queue.length)
        return number.get(0)
      },
      code: {
        python: `
def smallest_multiple(m, digits):
    allowed = sorted(digits)
    came_from, digit, queue = [None] * m, [0] * m, []

    def reach(rest, before, d):
        if came_from[rest] is None:
            came_from[rest] = before             #@ new
            digit[rest] = d                      #@ new
            queue.append(rest)                   #@ new

    for d in allowed:
        if d > 0:
            reach(d % m, -1, d)                  #@ first
    for rest in queue:
        if came_from[0] is not None:
            break
        for d in allowed:
            reach((10 * rest + d) % m, rest, d)  #@ take
    if came_from[0] is None:
        return ''                                #@ none
    text, rest = [], 0
    while rest != -1:
        text.append(str(digit[rest]))            #@ back
        rest = came_from[rest]                   #@ back
    return ''.join(reversed(text))
`,
        js: `
function smallestMultiple(m, digits) {
  const allowed = [...digits].sort((a, b) => a - b), unknown = -2;
  const cameFrom = new Int32Array(m).fill(unknown), digit = new Int32Array(m), queue = [];

  function reach(rest, before, d) {
    if (cameFrom[rest] !== unknown) return;
    cameFrom[rest] = before;                     //@ new
    digit[rest] = d;                             //@ new
    queue.push(rest);                            //@ new
  }

  for (const d of allowed) {
    if (d > 0) reach(d % m, -1, d);              //@ first
  }
  for (let i = 0; i < queue.length && cameFrom[0] === unknown; i++) {
    for (const d of allowed) reach((10 * queue[i] + d) % m, queue[i], d);    //@ take
  }
  if (cameFrom[0] === unknown) return '';        //@ none
  const text = [];
  for (let rest = 0; rest !== -1; rest = cameFrom[rest]) text.push(digit[rest]);    //@ back
  return text.reverse().join('');
}
`,
        java: `
import java.util.*;

class Solution {
  static final int UNKNOWN = -2;
  static int[] cameFrom, digit;
  static Deque<Integer> queue;

  static void reach(int rest, int before, int d) {
    if (cameFrom[rest] != UNKNOWN) return;
    cameFrom[rest] = before;                     //@ new
    digit[rest] = d;                             //@ new
    queue.add(rest);                             //@ new
  }

  static String smallestMultiple(int m, int[] digits) {
    int[] allowed = digits.clone();
    Arrays.sort(allowed);
    cameFrom = new int[m];
    digit = new int[m];
    queue = new ArrayDeque<>();
    Arrays.fill(cameFrom, UNKNOWN);

    for (int d : allowed) {
      if (d > 0) reach(d % m, -1, d);            //@ first
    }
    while (!queue.isEmpty() && cameFrom[0] == UNKNOWN) {
      int rest = queue.poll();                   //@ take
      for (int d : allowed) reach((10 * rest + d) % m, rest, d);    //@ take
    }
    if (cameFrom[0] == UNKNOWN) return "";       //@ none
    StringBuilder text = new StringBuilder();
    for (int rest = 0; rest != -1; rest = cameFrom[rest]) text.append(digit[rest]);    //@ back
    return text.reverse().toString();
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

string smallestMultiple(int m, const vector<int>& digits) {
  const int unknown = -2;
  vector<int> allowed = digits, cameFrom(m, unknown), digit(m, 0), queue;
  sort(allowed.begin(), allowed.end());

  auto reach = [&](int rest, int before, int d) {
    if (cameFrom[rest] != unknown) return;
    cameFrom[rest] = before;                     //@ new
    digit[rest] = d;                             //@ new
    queue.push_back(rest);                       //@ new
  };

  for (int d : allowed) {
    if (d > 0) reach(d % m, -1, d);              //@ first
  }
  for (int i = 0; i < (int)queue.size() && cameFrom[0] == unknown; i++) {
    const int rest = queue[i];                   //@ take
    for (int d : allowed) reach((10 * rest + d) % m, rest, d);    //@ take
  }
  if (cameFrom[0] == unknown) return "";         //@ none
  string text;
  for (int rest = 0; rest != -1; rest = cameFrom[rest]) text += char('0' + digit[rest]);    //@ back
  reverse(text.begin(), text.end());
  return text;
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Begins with a 0', js: changed({ first: 'true' }) },
    { name: 'Takes the digits in the order of the list', js: changed({ allowed: 'digits' }) },
    { name: 'Goes on with the newest number', js: changed({ take: 'queue.pop()', more: 'queue.length > 0' }) },
    { name: 'Uses each digit only once', js: changed({ again: 'allowed.filter((d) => !text.get(rest).includes(d))' }) },
    {
      name: 'Works with the whole number',
      js: `
function smallestMultiple(m, digits) {
  const allowed = [...digits].sort((a, b) => a - b), seen = new Set(), queue = allowed.filter((d) => d > 0);
  for (const number of queue) {
    const rest = number % m;
    if (rest === 0) return String(number);
    if (seen.has(rest)) continue;
    seen.add(rest);
    for (const d of allowed) queue.push(10 * number + d);
  }
  return '';
}
`,
    },
  ],
  mistakes: [
    { title: 'A 0 in front', text: 'If the search may begin with a 0, its first number is 0, and that is a multiple of everything. Put only the other digits into the queue at the start. Behind them the 0 is welcome.', wrong: 'Begins with a 0', shows: { m: 3, digits: [0, 1] } },
    { title: 'Unsorted digits', text: 'The list may have any order. Only with sorted digits do numbers of the same length come from small to large, and only then is the first hit the smallest.', wrong: 'Takes the digits in the order of the list', shows: { m: 3, digits: [6, 3] } },
    { title: 'Carrying the whole number along', text: 'After about 16 digits a usual number type rounds, and the remainders are wrong from then on. The remainder is enough to go on, and the digits can be read back at the end. For 19 and only the digit 1 the answer has 18 digits already.' },
    { title: 'A text for every remainder', text: 'It is tempting to keep the finished number next to each remainder. With up to 100,000 digits for 100,000 remainders these are billions of letters. One step back and one digit for each remainder say the same.' },
  ],
  questions: [
    { q: 'How long can the answer get?', a: 'At most m digits. On the way the remainders are all different, or a piece could be cut out and the number would be smaller. For the prime 99,989 and only the digit 1 it needs 99,988 digits.' },
    { q: 'Is there always an answer if both 0 and another digit are allowed?', a: 'Yes. Among the numbers 1, 11, 111 and so on, written with the other digit, two have the same remainder after at most m + 1 steps. Their difference is a multiple of m, and it has only this digit and zeros.' },
    { q: 'What if the digits of the number should have a small sum instead?', a: 'Then a step costs as much as its digit, and rings are not enough. Always go on from the remainder with the smallest sum so far, as in a search for cheapest ways.' },
    { q: 'How do I get the number modulo another one as well?', a: 'Take both remainders together as a point. For m and k there are m · k points then, and nothing else changes.' },
  ],
  related: ['measure-with-two-jugs', 'word-ladder', 'remainder-of-sums-and-products', 'walk-a-graph-in-rings', 'fewest-links-between-two-points'],
}
