const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const sayAll = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const say = (x) => x.toLocaleString('en-US')
const questions = (q) => `${q} ${q === 1 ? 'question' : 'questions'}`
// Least number of questions, with whole numbers of any size
function least(n) { let q = 0; while (BigInt(n) * BigInt(q + 1) + BigInt(n % 2 ? q - 1 : 0) > 2n ** BigInt(q)) q++; return q }
// How many drawers of the second kind belong into the question, so that both answers leave about the same number of cases
function evenOut(x, rest, b, q) { return Math.max(0, Math.min(b, Math.floor(((rest - x) * (q - 1) + b + 1) / 2))) }
// The drawers as dots: in the upper row while no answer speaks against them, in the lower one after one that does
function dots(n, none, one, asked = []) {
  if (n > 9) return { rows: [[none.length], [one.length]], top: ['drawers'], left: ['no false answer', 'one false answer'], tone: {} }
  const row = (own) => upTo(n).map((i) => (own.includes(i + 1) ? i + 1 : ''))
  return { rows: [row(none), row(one)], top: upTo(n).map((i) => `${i + 1}`), left: ['none false', 'one false'], tone: { now: asked.map((d) => [none.includes(d) ? 0 : 1, d - 1]), gone: upTo(n).filter((i) => !none.includes(i + 1) && !one.includes(i + 1)).flatMap((i) => [[0, i], [1, i]]) } }
}
const BOWLS = { type: 'grid', look: 'table', label: 'the drawers that are still possible' }

export default {
  rank: 23057,
  title: 'Find a number although one answer may be false',
  known: ["Ulam's game", 'Rényi and Ulam', 'error correcting questions'],
  also: ['twenty questions with a liar', 'searching with a lie', 'binary search with one wrong answer', 'pelc theorem', 'noisy binary search'],
  level: 'very hard',
  sections: ['binary-search', 'numbers'],
  parts: { games: 'chase-find-connect' },
  tags: ['game theory', 'maths', 'binary search'],
  topics: ['searching'],
  about: 'A ring lies in one of many drawers. You ask questions, and one of the answers may be wrong. How many questions are always enough?',

  task: [
    'Your grandfather has put a ring into one of n drawers, which are numbered from 1 to n. You want to find out which one, and you may only ask questions of one kind: you name **any group of drawers**, and he says whether the ring is in one of them, yes or no.',
    'He knows the drawer, but he is a little absent-minded: **at most one** of all his answers may be false. You do not notice which one, and maybe none is. Each of your questions may depend on the answers before it.',
    'You ask as cleverly as possible. For each number n in the list `drawers`, return how many questions are always enough to name the drawer for certain, in the worst case. With a single drawer that is 0.',
  ],
  call: {
    name: 'questionsNeeded',
    takes: { drawers: { type: 'long[]', label: 'Numbers of drawers', min: 1, max: 1000000000000000, least: 1, upTo: 1000, most: 5 } },
    gives: 'int[]',
  },
  examples: [
    { in: { drawers: [5, 12] }, out: [6, 7], why: '5 questions are too few for 5 drawers. After the first answer 3 drawers may fit and 2 not. Each of the 3 makes 5 cases, as none or one of 4 answers can still be false. So there are 3 · 5 + 2 = 17 cases, but 4 answers have only 16 patterns.' },
    { in: { drawers: [1, 2, 3] }, out: [0, 3, 5], why: 'With 2 drawers you ask three times for the first one and believe the majority. Two questions are not enough: if the answers differ, you know nothing.' },
    { in: { drawers: [28, 29] }, out: [8, 9], why: 'If all answers were true, 5 questions would do for both. Now 28 drawers make 28 · 9 = 252 cases, which fit into the 256 patterns of 8 answers. One drawer more makes 261, and that is too many.' },
  ],
  limits: [
    { is: '1 to 1,000 numbers', so: 'Each of them has to be answered with some hundred steps.' },
    { is: 'Up to 1,000,000,000,000,000 drawers', so: 'No table over the drawers fits. And a number of drawers times a number of questions passes 32 bits by far.' },
  ],
  hints: [
    'After some answers only two numbers matter: how many drawers fit all answers so far, and how many fit all but one. What does a question do to these two?',
    'Count cases and not drawers. A case says where the ring is and which answer is the false one, if any. How many cases does a drawer stand for if q questions are still to come? And how many patterns can q answers have?',
    'The number of cases must fit into the number of patterns, 2 to the power of q. That is nearly all. But an odd number of drawers cannot be split evenly by the first question. Check the larger part once more.',
  ],
  asks: {
    views: { chest: { type: 'grid', look: 'table', label: 'the drawers' } },
    *steps({ drawers: [n] }) {
      const cells = upTo(n).map((i) => i + 1), show = (text, tone = {}) => ({ say: text, chest: { rows: [cells], tone: Object.fromEntries(Object.entries(tone).map(([k, all]) => [k, all.map((i) => [0, i])])) } })
      yield show('Five drawers, and a ring is in one of them. You may ask questions that are answered with yes or no.')
      yield show('You ask: is it in 1 or 2? He says yes. If he were always right, 3, 4 and 5 would be out.', { now: [0, 1] })
      yield show('But this may be the false answer. So 3, 4 and 5 are still possible, as long as all other answers are true.', { now: [0, 1], pair: [2, 3, 4] })
      yield show('You ask: is it in 1 or 3? He says no. That is the second answer against drawer 3, so 3 is out.', { bad: [2], pair: [0, 3, 4], now: [1] })
      yield show('So you go on until a single drawer is left. Asking everything three times would work too, but it takes longer.', { gone: [0, 2, 3, 4], good: [1] })
      yield show('With the best questions 6 are always enough for 5 drawers, and 7 for 12 drawers. Return [6, 7].', { good: cells.map((_, i) => i) })
    },
  },
  hidden: [
    { name: 'A single drawer', in: { drawers: [1] }, breaks: 'Asking at least once. There is nothing to find out, so the answer is 0.', catches: ['Asks every question twice'] },
    { name: 'Two drawers', in: { drawers: [2] }, breaks: 'Calling 2 questions enough. If one answer says yes and the other one no, nobody knows which was false.', catches: ['Adds three questions every time', 'Adds the extra for even numbers too'] },
    { name: 'Odd numbers at the border', in: { drawers: [3, 9, 51] }, breaks: 'Stopping when all cases fit. 9 drawers make 63 cases for 64 patterns, but the first question leaves up to 34 cases for 32 patterns.', catches: ['Forgets that odd numbers split unevenly'] },
    { name: 'Even numbers at the border', in: { drawers: [28, 2] }, breaks: 'Asking one question too many. 28 drawers make 252 cases for 256 patterns, and the first question splits them into two equal halves.', catches: ['Adds the extra for even numbers too'] },
    { name: 'A little more than a power of two', in: { drawers: [17, 33] }, breaks: 'Filling up with empty drawers to the next power of two. For 32 drawers 9 questions are needed, for 17 only 8.', catches: ['Rounds up to a power of two', 'Asks every question three times'] },
    { name: 'The same number again', in: { drawers: [6, 1, 6, 6] }, breaks: 'Returning each different number only once. The list of answers is as long as the list of drawers.', catches: ['Asks every question twice'] },
    { name: 'All numbers up to thirty', in: { drawers: upTo(30).map((i) => i + 1) }, breaks: 'A rule that was guessed from a few numbers. Here every small case is asked for at the same time.', catches: ['Forgets that odd numbers split unevenly', 'Adds the extra for even numbers too', 'Rounds up to a power of two', 'Adds three questions every time'] },
    { name: 'A thousand numbers by chance', size: 1000, make: 'random', breaks: 'Trying all ways to split the drawers into two parts. With more than a hundred drawers that takes longer than anybody waits.', catches: ['try-every-question', 'Counts in 32 bits', 'Asks every question three times', 'Asks every question twice', 'Rounds up to a power of two'] },
    { name: 'A thousand numbers at the borders', size: 1000, make: 'worst', breaks: 'Rounding. Each of these numbers lies next to the last one that a number of questions is enough for, so a single drawer decides.', catches: ['try-every-question', 'Counts in 32 bits', 'Adds the extra for even numbers too', 'Forgets that odd numbers split unevenly'] },
    { name: 'A large odd number at its border', size: 327534518354217, make: (r, n) => ({ drawers: [n, n + 1, Math.max(1, n - 1)] }), breaks: 'Stopping when all cases fit. For this odd number 54 questions would just do by that, but 55 are needed, and for one drawer less 54.', catches: ['try-every-question', 'Forgets that odd numbers split unevenly', 'Counts in 32 bits'] },
    { name: 'Most drawers', size: 1000000000000000, make: (r, n) => ({ drawers: [n, Math.max(1, n - 1)] }), breaks: 'Counting in 32 bits. A thousand billion drawers times 57 is a number with 17 digits.', catches: ['try-every-question', 'Counts in 32 bits'] },
  ],
  random: (r, n) => ({ drawers: n ? r.list(Math.min(1000, n), () => r.int(1, n < 1000 ? 40 : r.pick([1000000, 1000000000000, 1000000000000000]))) : r.list(r.int(1, 4), () => r.int(1, 30)) }),
  worst: (n) => ({ drawers: upTo(Math.min(1000, n)).map((i) => { const all = n < 1000 ? 7 : 54, q = 2 + (i % all); return Math.max(1, Number(2n ** BigInt(q) / BigInt(q + 1)) + (Math.floor(i / all) % 5) - 2) }) }),

  approaches: [
    {
      id: 'try-every-question',
      name: 'Try every question for both groups',
      time: 'O(n⁴ · q)', space: 'O(n² · q)', growth: false,
      cost: 'n is the number of drawers, q the number of questions. There are about n² · q positions, and each of them tries up to n² splits. 40 drawers are quickly done, 200 are not.',
      idea: [
        'What counts after some answers are two groups: **a** drawers that fit every answer so far, and **b** drawers that one answer speaks against. A drawer with two answers against it is out. Which drawers they are does not matter.',
        'A question names x drawers of the first group and y of the second. After a yes the other a − x fall into the second group, and the other b − y are out. After a no it is the other way round.',
        'So q questions are enough if there is a question after which q − 1 are enough, whatever the answer is. With one drawer left, no question is needed. Try q = 0, 1, 2 and so on until it works.',
      ],
      right: 'The function follows the rules word for word: you choose the question, and the answer may be the worse one each time. As the answers may contradict any drawer only once, the two groups hold all that is known. And q is raised by one each time, so the first number that works is the smallest.',
      use: 'To find out the truth for small numbers, before you believe in any formula.',
      views: { least: { type: 'grid', look: 'table', label: 'least questions for a (down) and b (across)' } },
      *steps({ drawers }) {
        const [n] = drawers, known = new Map(), k = Math.min(n, 6)
        const enough = (a, b, q) => {
          if (a + b <= 1) return true
          if (a + b > 2 ** q) return false
          const key = `${a} ${b} ${q}`
          if (!known.has(key)) { let ok = false; for (let x = 0; x <= a && !ok; x++) for (let y = 0; y <= b && !ok; y++) ok = enough(x, a - x + y, q - 1) && enough(a - x, x + b - y, q - 1); known.set(key, ok) }
          return known.get(key)
        }
        const rows = upTo(k + 1).map((a) => upTo(k + 1 - a).map(() => '')), show = (tone = {}) => ({ rows: rows.map((r) => [...r]), top: upTo(k + 1).map(String), left: upTo(k + 1).map(String), tone })
        const count = (m) => { let q = 0; while (!enough(m, 0, q)) q++; return q }
        const all = count(n)
        for (let q = 0; q <= all; q++) {
          const fresh = rows.flatMap((r, a) => r.flatMap((x, b) => (x === '' && enough(a, b, q) ? [[a, b]] : [])))
          for (const [a, b] of fresh) rows[a][b] = q
          const last = fresh.filter(([a]) => a).at(-1) ?? fresh.at(-1), done = enough(n, 0, q)
          if (q > 9) continue
          yield { at: done ? 'found' : 'more', say: q ? `${questions(q)}: ${fresh.length ? `enough for ${fresh.length} more ${fresh.length === 1 ? 'pair' : 'pairs'}, such as ${last[0]} without a false answer and ${last[1]} with one` : 'enough for no other pair'}. ${done ? `And for ${n} at the start.` : `Not for ${n} at the start.`}` : `Without a question only one drawer may be left. ${done ? 'That is so at the start already.' : `So 0 is not enough for ${n}.`}`, vars: { q }, least: show({ now: fresh, ...(done && n <= k ? { good: [[n, 0]] } : {}) }) }
        }
        const out = drawers.map(count)
        yield { at: 'end', say: `${out.length > 1 ? 'The same for each number in the list. ' : ''}Return [${out.join(', ')}].`, vars: {}, least: show(n <= k ? { good: [[n, 0]] } : {}) }
        return out
      },
      code: {
        python: `
def questions_needed(drawers):
    known = {}

    # a drawers fit all answers, b fit all but one. Do q questions settle it?
    def enough(a, b, q):
        if a + b <= 1:
            return True
        if a + b > 2 ** q:
            return False
        if (a, b, q) not in known:
            known[a, b, q] = split(a, b, q)
        return known[a, b, q]

    def split(a, b, q):
        for x in range(a + 1):
            for y in range(b + 1):
                if enough(x, a - x + y, q - 1) and enough(a - x, x + b - y, q - 1):
                    return True
        return False

    out = []
    for n in drawers:
        q = 0
        while not enough(n, 0, q):
            q += 1                                   #@ more
        out.append(q)                                #@ found
    return out                                       #@ end
`,
        js: `
function questionsNeeded(drawers) {
  const known = new Map();
  // a drawers fit all answers, b fit all but one. Do q questions settle it?
  function enough(a, b, q) {
    if (a + b <= 1) return true;
    if (a + b > 2 ** q) return false;
    const key = a + ' ' + b + ' ' + q;
    if (!known.has(key)) known.set(key, split(a, b, q));
    return known.get(key);
  }
  function split(a, b, q) {
    for (let x = 0; x <= a; x++) {
      for (let y = 0; y <= b; y++) {
        if (enough(x, a - x + y, q - 1) && enough(a - x, x + b - y, q - 1)) return true;
      }
    }
    return false;
  }
  const out = [];
  for (const n of drawers) {
    let q = 0;
    while (!enough(n, 0, q)) q++;                    //@ more
    out.push(q);                                     //@ found
  }
  return out;                                        //@ end
}
`,
        java: `
import java.util.HashMap;
import java.util.List;
import java.util.Map;

class Solution {
  static Map<List<Long>, Boolean> known = new HashMap<>();

  // a drawers fit all answers, b fit all but one. Do q questions settle it?
  static boolean enough(long a, long b, int q) {
    if (a + b <= 1) return true;
    if (a + b > 1L << q) return false;
    List<Long> key = List.of(a, b, (long) q);
    if (!known.containsKey(key)) known.put(key, split(a, b, q));
    return known.get(key);
  }

  static boolean split(long a, long b, int q) {
    for (long x = 0; x <= a; x++) {
      for (long y = 0; y <= b; y++) {
        if (enough(x, a - x + y, q - 1) && enough(a - x, x + b - y, q - 1)) return true;
      }
    }
    return false;
  }

  static int[] questionsNeeded(long[] drawers) {
    int[] out = new int[drawers.length];
    for (int i = 0; i < drawers.length; i++) {
      int q = 0;
      while (!enough(drawers[i], 0, q)) q++;         //@ more
      out[i] = q;                                    //@ found
    }
    return out;                                      //@ end
  }
}
`,
        cpp: `
#include <map>
#include <tuple>
#include <vector>
using namespace std;

struct Search {
  map<tuple<long long, long long, int>, bool> known;

  // a drawers fit all answers, b fit all but one. Do q questions settle it?
  bool enough(long long a, long long b, int q) {
    if (a + b <= 1) return true;
    if (a + b > 1LL << q) return false;
    const auto key = make_tuple(a, b, q);
    if (!known.count(key)) known[key] = split(a, b, q);
    return known[key];
  }

  bool split(long long a, long long b, int q) {
    for (long long x = 0; x <= a; x++) {
      for (long long y = 0; y <= b; y++) {
        if (enough(x, a - x + y, q - 1) && enough(a - x, x + b - y, q - 1)) return true;
      }
    }
    return false;
  }
};

vector<int> questionsNeeded(const vector<long long>& drawers) {
  Search search;
  vector<int> out;
  for (long long n : drawers) {
    int q = 0;
    while (!search.enough(n, 0, q)) q++;             //@ more
    out.push_back(q);                                //@ found
  }
  return out;                                        //@ end
}
`,
      },
    },
    {
      id: 'ask-the-fairest-question',
      name: 'Always ask so that both answers weigh the same',
      time: 'O(k · q)', space: 'O(q)', growth: false,
      cost: 'k is the number of entries, q the most questions. Too few questions are refused at once. Otherwise both answers leave nearly the same, so about 3 positions come up per question, and 160 for a million billion drawers.',
      idea: [
        'Give each drawer a **weight**: the number of cases it stands for. With q questions to come, a drawer without a false answer stands for q + 1 cases: no answer is false, or one of the q that follow. A drawer with one answer against it stands for 1, as all others must be true then.',
        'All cases together are a · (q + 1) + b. Each question splits them into those that fit the yes and those that fit the no. If one side is heavier than it must be, the answer may be just that one. So **split as evenly as possible**: half of the first group, and as many of the second as it takes to level the scales.',
        'Play the game like this with both answers, and see whether one drawer is left in the end. Raise the number of questions until it works.',
      ],
      right: 'If it works, it is a real way to ask, so that many questions are enough. If there are more cases than patterns of answers, two cases with different drawers share a pattern, and nobody can tell them apart. So it cannot work with fewer. Between the two there is no gap: once the second group holds q − 1 drawers, it levels every uneven half of the first one.',
      use: 'To play the game for real, as it says which drawers to name. And as a check for the formula.',
      views: { bowls: BOWLS },
      *steps({ drawers }) {
        const [n] = drawers, all = upTo(Math.min(n, 9)).map((i) => i + 1), left = least(n), start = () => dots(n, n > 9 ? { length: n, includes: () => false } : all, [])
        let q = 0
        while (BigInt(n) * BigInt(q + 1) > 2n ** BigInt(q)) q++
        if (q) yield { at: 'weigh', say: `With ${questions(q - 1)} each of the ${say(n)} drawers would stand for ${q} ${q === 1 ? 'case' : 'cases'}: ${say(n * q)} in all, but there are only ${say(2 ** (q - 1))} patterns of answers.`, vars: {}, bowls: start() }
        for (; q < left; q++) { const x = Math.ceil(n / 2); yield { at: ['weigh', 'both'], say: `With ${q} the ${say(n * (q + 1))} cases fit into ${say(2 ** q)}. But naming ${say(x)} drawers and hearing yes leaves ${say(x)} · ${q} + ${say(n - x)} = ${say(x * q + n - x)}, and ${questions(q - 1)} only tell ${say(2 ** (q - 1))} apart.`, vars: {}, bowls: dots(n, n > 9 ? { length: x, includes: () => false } : all.slice(0, x), n > 9 ? { length: n - x, includes: () => false } : all.slice(x)) } }
        if (n <= 9) {
          let none = all, one = []
          for (; none.length + one.length > 1; q--) {
            const x = Math.ceil(none.length / 2), rest = none.length - x, y = evenOut(x, rest, one.length, q)
            const asked = [...none.slice(0, x), ...one.slice(0, y)], yes = [none.slice(0, x), [...none.slice(x), ...one.slice(0, y)]], no = [none.slice(x), [...none.slice(0, x), ...one.slice(y)]]
            const weight = ([a, b]) => a.length * q + b.length, heavy = weight(yes) >= weight(no)
            yield { at: ['split', 'both'], say: `${questions(q)} left. Ask for ${sayAll([...asked].sort((a, b) => a - b))}: yes leaves ${weight(yes)}, no ${weight(no)} ${weight(no) === 1 ? 'case' : 'cases'}, and ${say(2 ** (q - 1))} fit. Say he answers ${heavy ? 'yes' : 'no'}.`, vars: {}, bowls: dots(n, none, one, asked) }
            ;[none, one] = heavy ? yes : no
          }
          yield { at: 'settled', say: `Only drawer ${[...none, ...one][0]} is left, whether he was wrong once or not.`, vars: {}, bowls: dots(n, none, one) }
        }
        const out = drawers.map(least)
        yield { at: 'end', say: `So ${questions(left)} ${left === 1 ? 'is' : 'are'} enough for ${say(n)}. ${out.length > 1 ? 'Do the same for the other numbers. ' : ''}Return [${out.join(', ')}].`, vars: {}, bowls: start() }
        return out
      },
      code: {
        python: `
def questions_needed(drawers):
    def enough(a, b, q):
        if a + b <= 1:
            return True                              #@ settled
        if a * (q + 1) + b > 2 ** q:                 #@ weigh
            return False
        if (a, b, q) not in known:
            rest = a // 2
            x = a - rest                             #@ split
            y = max(0, min(b, ((rest - x) * (q - 1) + b + 1) // 2))
            known[a, b, q] = (enough(x, rest + y, q - 1)   #@ both
                              and enough(rest, x + b - y, q - 1))
        return known[a, b, q]

    out = []
    for n in drawers:
        known, q = {}, 0
        while not enough(n, 0, q):
            q += 1
        out.append(q)
    return out                                       #@ end
`,
        js: `
function questionsNeeded(drawers) {
  let known;
  function enough(a, b, q) {
    if (a + b <= 1n) return true;                    //@ settled
    if (a * (q + 1n) + b > 2n ** q) return false;    //@ weigh
    const key = a + ' ' + b + ' ' + q;
    if (!known.has(key)) {
      const rest = a / 2n, x = a - rest;             //@ split
      let y = ((rest - x) * (q - 1n) + b + 1n) / 2n;
      if (y < 0n) y = 0n;
      if (y > b) y = b;
      const good = enough(x, rest + y, q - 1n) &&    //@ both
        enough(rest, x + b - y, q - 1n);
      known.set(key, good);
    }
    return known.get(key);
  }
  const out = [];
  for (const n of drawers) {
    known = new Map();
    let q = 0;
    while (!enough(BigInt(n), 0n, BigInt(q))) q++;
    out.push(q);
  }
  return out;                                        //@ end
}
`,
        java: `
import java.util.HashMap;
import java.util.List;
import java.util.Map;

class Solution {
  static Map<List<Long>, Boolean> known;

  static boolean enough(long a, long b, int q) {
    if (a + b <= 1) return true;                     //@ settled
    if (a * (q + 1) + b > 1L << q) return false;     //@ weigh
    List<Long> key = List.of(a, b, (long) q);
    if (!known.containsKey(key)) {
      long rest = a / 2, x = a - rest;               //@ split
      long y = Math.max(0, Math.min(b, ((rest - x) * (q - 1) + b + 1) / 2));
      boolean good = enough(x, rest + y, q - 1)      //@ both
          && enough(rest, x + b - y, q - 1);
      known.put(key, good);
    }
    return known.get(key);
  }

  static int[] questionsNeeded(long[] drawers) {
    int[] out = new int[drawers.length];
    for (int i = 0; i < drawers.length; i++) {
      known = new HashMap<>();
      int q = 0;
      while (!enough(drawers[i], 0, q)) q++;
      out[i] = q;
    }
    return out;                                      //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <map>
#include <tuple>
#include <vector>
using namespace std;

struct Play {
  map<tuple<long long, long long, int>, bool> known;

  bool enough(long long a, long long b, int q) {
    if (a + b <= 1) return true;                     //@ settled
    if (a * (q + 1) + b > 1LL << q) return false;    //@ weigh
    const auto key = make_tuple(a, b, q);
    if (!known.count(key)) {
      const long long rest = a / 2, x = a - rest;    //@ split
      const long long y = max(0LL, min(b, ((rest - x) * (q - 1) + b + 1) / 2));
      const bool good = enough(x, rest + y, q - 1)   //@ both
          && enough(rest, x + b - y, q - 1);
      known[key] = good;
    }
    return known[key];
  }
};

vector<int> questionsNeeded(const vector<long long>& drawers) {
  vector<int> out;
  for (long long n : drawers) {
    Play play;
    int q = 0;
    while (!play.enough(n, 0, q)) q++;
    out.push_back(q);
  }
  return out;                                        //@ end
}
`,
      },
    },
    {
      id: 'count-the-cases',
      name: 'Count the cases, and for odd numbers once more',
      time: 'O(k · log n)', space: 'O(1)', growth: false,
      cost: 'k is the number of entries, n the largest of them. Each more question doubles the patterns, so even for a million billion drawers the loop ends after 56 rounds.',
      idea: [
        'A **case** says in which drawer the ring is and which answer is false, if any. With q questions there are n · (q + 1) cases, and each of them leads to its own row of yes and no. There are only 2 to the power of q such rows. So n · (q + 1) must not be larger.',
        'For even n that is the whole story. For **odd** n look one question further. It names (n + 1) / 2 drawers or leaves out that many, and the answer may be the bad one. Then (n + 1) / 2 · q + (n − 1) / 2 cases are left for q − 1 questions.',
        'Write this as a condition on q as well, by taking everything twice: n · (q + 1) + q − 1 must not be larger than 2 to the power of q. Raise q until the condition holds.',
      ],
      right: [
        'Fewer questions cannot do: two cases with the same row of answers and different drawers could not be told apart, and cases of the same drawer have different rows anyway. For an odd n the larger half is there after any first question, so its count has to fit as well.',
        'That this many are enough is shown by playing with the fairest question. After the first question the second group is almost as large as the first, and it grows against it with each answer. So there are enough drawers of weight 1 to level the scales. For small n, where this is not plain to see, the first way gives the same numbers. Ulam asked this question in 1976, and Andrzej Pelc answered it for all n in 1987.',
      ],
      use: 'Whenever only the number of questions is asked for. The same count tells how many digits have to be added to a message so that one wrong digit can be mended.',
      views: { bowls: BOWLS, table: { type: 'grid', look: 'table', label: 'by questions: cases, twice the half, patterns' } },
      *steps({ drawers }) {
        const [n] = drawers, rows = [], left = [], show = (tone = {}) => ({ rows: rows.length ? rows.map((r) => [...r]) : [['', '', '']], left: left.length ? [...left] : ['0'], tone })
        const all = upTo(Math.min(n, 9)).map((i) => i + 1), many = (k) => ({ length: k, includes: () => false })
        const put = (q) => { rows.push([say(n * (q + 1)), n % 2 ? say(n * (q + 1) + q - 1) : '–', say(2 ** q)]); left.push(`${q}`) }
        const fits = (q) => n * (q + 1) <= 2 ** q
        let q = 0
        yield { at: [], say: `A drawer that no answer speaks against stands for 1 more case than there are questions to come. All ${say(n)} drawers begin like that.`, vars: {}, bowls: dots(n, n > 9 ? many(n) : all, []), table: show() }
        while (!fits(q)) q++
        const few = q
        for (let p = Math.max(0, q - 3); p < q; p++) put(p)
        if (few) yield { at: ['weigh', 'more'], say: `Fewer than ${questions(few)} can never do. With ${few - 1} there are ${say(n)} · ${few} = ${say(n * few)} cases, but only ${say(2 ** (few - 1))} patterns of answers.`, vars: {}, bowls: dots(n, n > 9 ? many(n) : all, []), table: show({ bad: rows.map((_, i) => [i, 0]) }) }
        for (; q < least(n); q++) {
          put(q)
          const x = Math.ceil(n / 2)
          yield { at: ['weigh', 'more'], say: `With ${q} the ${say(n * (q + 1))} cases would fit. But ${say(n)} is odd: after the first answer up to ${say(x)} · ${q} + ${say(n - x)} = ${say(x * q + n - x)} are left, for ${say(2 ** (q - 1))} patterns. Too many.`, vars: {}, bowls: dots(n, n > 9 ? many(x) : all.slice(0, x), n > 9 ? many(n - x) : all.slice(x)), table: show({ bad: [[rows.length - 1, 1]] }) }
        }
        put(q)
        yield { at: 'enough', say: n % 2 ? `With ${q} both counts fit into ${say(2 ** q)}. So ${say(n)} ${n === 1 ? 'drawer needs' : 'drawers need'} ${questions(q)}.` : `With ${q} the ${say(n * (q + 1))} cases fit into ${say(2 ** q)}, and an even number can be halved. So ${say(n)} drawers need ${questions(q)}.`, vars: {}, bowls: dots(n, n > 9 ? many(n) : all, []), table: show({ good: upTo(3).map((c) => [rows.length - 1, c]) }) }
        const out = [q]
        for (const m of drawers.slice(1)) {
          const p = least(m)
          out.push(p)
          if (out.length < 6) yield { at: 'enough', say: p ? `${say(m)}: ${questions(p)}. ${say(m)} · ${p + 1}${m % 2 ? ` + ${p - 1}` : ''} is at most ${say(2 ** p)}, and with one question less it does not fit.` : `${say(m)}: nothing to ask, so 0.`, vars: {}, bowls: dots(m, m > 9 ? many(m) : upTo(m).map((i) => i + 1), []), table: { rows: [[say(m * (p + 1)), m % 2 ? say(m * (p + 1) + p - 1) : '–', say(2 ** p)]], left: [`${p}`], tone: { good: upTo(3).map((c) => [0, c]) } } }
        }
        yield { at: 'end', say: `Return [${out.join(', ')}].`, vars: {} }
        return out
      },
      code: {
        python: `
def questions_needed(drawers):
    out = []
    for n in drawers:
        q = 0
        while n * (q + 1) + (q - 1) * (n % 2) > 2 ** q:   #@ weigh
            q += 1                                   #@ more
        out.append(q)                                #@ enough
    return out                                       #@ end
`,
        js: `
function questionsNeeded(drawers) {
  const out = [];
  for (const number of drawers) {
    const n = BigInt(number);   // the products pass 2 to the power of 53
    let q = 0n;
    while (n * (q + 1n) + (q - 1n) * (n % 2n) > 2n ** q) {   //@ weigh
      q++;                                           //@ more
    }
    out.push(Number(q));                             //@ enough
  }
  return out;                                        //@ end
}
`,
        java: `
class Solution {
  static int[] questionsNeeded(long[] drawers) {
    int[] out = new int[drawers.length];
    for (int i = 0; i < drawers.length; i++) {
      long n = drawers[i];
      int q = 0;
      while (n * (q + 1) + (q - 1) * (n % 2) > 1L << q) {   //@ weigh
        q++;                                         //@ more
      }
      out[i] = q;                                    //@ enough
    }
    return out;                                      //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> questionsNeeded(const vector<long long>& drawers) {
  vector<int> out;
  for (long long n : drawers) {
    int q = 0;
    while (n * (q + 1) + (q - 1) * (n % 2) > 1LL << q) {   //@ weigh
      q++;                                           //@ more
    }
    out.push_back(q);                                //@ enough
  }
  return out;                                        //@ end
}
`,
      },
    },
  ],
  wrong: [
    ['Asks every question three times', 'return 3 * halves(n);'],
    ['Adds three questions every time', 'return n > 1 ? halves(n) + 3 : 0;'],
    ['Asks every question twice', 'return 2 * halves(n) + 1;'],
    ['Forgets that odd numbers split unevenly', 'return fits(n, 0);'],
    ['Adds the extra for even numbers too', 'return fits(n, 1);'],
    ['Rounds up to a power of two', 'return fits(2 ** halves(n), 0);'],
    ['Counts in 32 bits', 'let q = 0;\n    while (((Math.imul(n, q + 1) + (n % 2 ? q - 1 : 0)) | 0) > 2 ** q) q++;\n    return q;'],
  ].map(([name, body]) => ({
    name,
    js: `
function questionsNeeded(drawers) {
  const halves = (n) => { let q = 0; while (2 ** q < n) q++; return q; };
  const fits = (n, extra) => {
    let q = 0;
    while (BigInt(n) * BigInt(q + 1) + BigInt(extra * Math.max(0, q - 1)) > 2n ** BigInt(q)) q++;
    return q;
  };
  return drawers.map((n) => {
    ${body}
  });
}
`,
  })),
  mistakes: [
    { title: 'Asking everything three times', text: 'The majority of three answers is right, so this works. But it protects against a false answer at every single question, and there is only one in the whole game.', wrong: 'Asks every question three times', shows: { drawers: [11] } },
    { title: 'Taking the extra for a fixed price', text: 'From 3 to 28 drawers the false answer costs exactly three questions more than plain halving. But with more questions there are more places where it can hide, so the price goes up.', wrong: 'Adds three questions every time', shows: { drawers: [60] } },
    { title: 'Asking everything twice', text: 'Two equal answers must be true, and if they differ, a third question decides. That is better than three times, and right for 2, 3 and 4 drawers. After that it costs more and more questions too many.', wrong: 'Asks every question twice', shows: { drawers: [7, 4] } },
    { title: 'Believing the count alone', text: 'That all cases fit into the patterns is needed, but for odd numbers it is not enough. The first question cannot cut 9 drawers in half, and the larger part is too large for the questions that are left.', wrong: 'Forgets that odd numbers split unevenly', shows: { drawers: [93] } },
    { title: 'Being too careful with even numbers', text: 'The extra belongs only to odd numbers. An even number splits evenly, and after that there are drawers of weight 1 to level everything.', wrong: 'Adds the extra for even numbers too', shows: { drawers: [170] } },
    { title: 'Counting in 32 bits', text: 'The number of cases has up to 17 digits. In Java and C++ it needs `long` or `long long`, and the power of two on the other side as well.' },
  ],
  questions: [
    { q: 'How do I ask in practice?', a: 'Keep two lists: drawers without an answer against them, and drawers with one. Name half of the first list and about half of the second. After each answer move the contradicted ones down by one. With 16 drawers you can even fix all seven questions beforehand.' },
    { q: 'What if two answers may be false?', a: 'Then there are three groups, and a drawer without a false answer stands for 1 + q + q(q − 1)/2 cases. The count by patterns is still a lower bound, and it is reached for most numbers. The exceptions are harder to describe.' },
    { q: 'What if I have to fix all questions beforehand?', a: 'Then you need a list of words of yes and no in which any two differ in at least three places. That is a code that mends one error. For some numbers it takes one question more than asking step by step.' },
    { q: 'May I ask only “is the number larger than x”?', a: 'In this task you may name any group. With comparisons alone you have less choice. Then 8 drawers need 7 questions instead of 6, and 13 need 8 instead of 7. Up to 50 drawers it is never more than one question extra.' },
    { q: 'Why do the false answers cost so little?', a: 'Because the number of cases grows only by the factor q + 1, while every question doubles the patterns. For a million billion drawers that factor is 57, and six more questions take care of it.' },
  ],
  related: ['cost-of-guessing-in-the-worst-case', 'crack-the-code-in-as-few-guesses-as-possible', 'which-secret-codes-are-still-possible', 'best-mix-of-secret-choices'],
}
