const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const plus = (list) => (list.length ? list.join(' + ') : 'nothing')
// Every sum of these places with one way to get it, in the order in which the code finds them
function partsOf(invoices, places) {
  const parts = new Map([[0, []]])
  for (const i of places) for (const [sum, at] of [...parts]) if (!parts.has(sum + invoices[i])) parts.set(sum + invoices[i], [...at, i])
  return parts
}

export default {
  rank: 415,
  title: 'Reach a sum with 40 large numbers',
  known: ['meet in the middle'],
  also: ['subset sum with large values', 'split and list', 'closest subsequence sum'],
  level: 'hard',
  sections: ['two-pointers', 'backtracking'],
  tags: ['meet in the middle', 'recursion', 'hash set', 'two pointers', 'bitmask'],
  topics: ['sorting', 'searching', 'hash-tables'],
  about: 'Can some of 40 very large numbers add up to exactly a given sum? Two halves of the list make the search a million times shorter.',

  task: [
    'A firm has written `invoices`, a list of amounts in cents. Now a payment comes in, `paid` cents, and the customer has forgotten to say what it is for.',
    'Can it be the exact sum of some of the invoices? Every invoice is paid at most once, and always in full. Return true or false. There are at most 40 invoices, but the amounts can be huge.',
  ],
  call: {
    name: 'canBeSum',
    takes: {
      invoices: { type: 'long[]', label: 'Invoices', min: 1, max: 100000000000000, least: 1, upTo: 40, most: 6 },
      paid: { type: 'long', label: 'Payment', min: 1, max: 4000000000000000 },
    },
    gives: 'bool',
  },
  examples: [
    { in: { invoices: [7, 22, 9, 31, 18, 15], paid: 44 }, out: true, why: '7 + 22 + 15 = 44. Beginning with the largest one that fits does not find it: 31 leaves 13, then 9 leaves 4, and nothing is that small.' },
    { in: { invoices: [4, 10, 6, 12], paid: 15 }, out: false, why: 'All four amounts are even, so an odd payment cannot be made of them.' },
    { in: { invoices: [5, 8, 20], paid: 10 }, out: false, why: 'Two times 5 would be 10, but there is only one invoice for 5.' },
    { in: { invoices: [9, 14, 3, 6], paid: 23 }, out: true, why: '9 + 14 = 23. The other two invoices are not needed.' },
  ],
  limits: [
    { is: '1 to 40 invoices', so: 'Each one is paid or not, which makes 2⁴⁰ selections, more than a trillion. For 20 invoices it is only about a million.' },
    { is: 'Amounts up to 100,000,000,000,000', so: 'A table with a place for every sum up to `paid` cannot be stored. In Java and C++ the sums need 64 bits.' },
  ],
  hints: [
    'With 20 invoices you could try all selections, about a million. With 40 it is a million times a million. Can you get by with two small searches in place of the large one?',
    'Cut the list into two halves. Every selection is a part from the left half together with a part from the right one, and one of the parts may be empty.',
    'Write down all sums of the left half. If the right half gives 15 and 44 were paid, which sum do you have to look for on the left?',
  ],
  asks: {
    views: { invoices: { type: 'row', label: 'invoices', index: false }, sum: { type: 'map', label: 'the payment and the sum so far' } },
    *steps({ invoices }) {
      const draw = (say, tone, sum, look) => ({ say, vars: {}, invoices: { cells: invoices, tone }, sum: { pairs: sum === null ? [['paid', 44]] : [['paid', 44], ['sum', sum]], tone: sum === null ? {} : { [look]: ['sum'] } } })
      yield draw('Six invoices, and 44 cents were paid. Which invoices could that be?', {}, null)
      yield draw('Try the largest one that fits, 31, and then 9. That makes 40.', { now: [3, 2] }, 40, 'now')
      yield draw('4 are missing, and no invoice is that small. So this way leads nowhere, although an answer exists.', { bad: [3, 2] }, 40, 'bad')
      yield draw('7 + 22 + 15 is exactly 44. They need not stand side by side.', { good: [0, 1, 5] }, 44, 'good')
      yield draw('One such selection is enough. The answer is true.', { good: [0, 1, 5] }, 44, 'good')
    },
  },
  cases: [
    { name: 'One invoice, paid exactly', in: { invoices: [250], paid: 250 } },
    { name: 'One invoice, one cent short', in: { invoices: [250], paid: 249 } },
    { name: 'All invoices at once', in: { invoices: [3, 5, 8], paid: 16 } },
    { name: 'More than all invoices together', in: { invoices: [3, 5, 8], paid: 17 } },
    { name: 'Equal amounts', in: { invoices: [6, 6, 6, 6], paid: 18 } },
    { name: 'Equal amounts that miss it', in: { invoices: [6, 6, 6], paid: 15 } },
    { name: 'Only the right half is needed', in: { invoices: [1, 1, 40, 50], paid: 90 } },
    { name: 'Only the first invoice', in: { invoices: [17, 30, 45, 60], paid: 17 } },
    { name: 'Every one twice as large', in: { invoices: [1, 2, 4, 8, 16, 32], paid: 45 } },
    { name: 'Huge amounts, exact to the cent', in: { invoices: [100000000000000, 99999999999999, 1, 50000000000000], paid: 200000000000000 } },
    { name: 'The smallest invoice', in: { invoices: [1, 5], paid: 1 } },
    { name: 'All forty, as large as they can be', in: { invoices: Array(40).fill(100000000000000), paid: 4000000000000000 } },
  ],
  large: [20, 40],
  random(r, size) {
    const n = size ?? r.int(1, 6), top = size === undefined ? r.pick([9, 30, 200]) : 100000000000000
    const invoices = r.ints(n, 1, top), some = invoices.filter(() => r.chance(0.5)), sum = some.reduce((s, x) => s + x, 0)
    return { invoices, paid: Math.max(1, sum + (size === undefined && r.chance(0.5) ? r.pick([-1, 1, 2]) : 0)) }
  },
  // Only even amounts and an odd payment: no selection fits, so all of them have to be ruled out
  worst: (n) => ({ invoices: range(0, n).map((i) => 2 * (20000000000000 + i * 611953000007)), paid: 2 * Math.floor(n / 2) * 25000000000000 + 1 }),

  approaches: [
    {
      id: 'try-every-selection',
      name: 'Pay or leave out, one invoice after the other',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'Every invoice doubles the number of selections. 20 invoices have about a million, 40 have a trillion, and at 100 million looks a second that takes three hours.',
      idea: [
        'Go through the invoices and decide for each one: is it part of the payment or not? Keep what is left of the payment. If it comes to exactly 0, a selection was found.',
        'If the rest falls below 0 or no invoice is left, go back to the last decision and try the other way.',
      ],
      right: 'Every selection is a row of such decisions, and all rows are tried, except those that were too large already. No amount is negative, so a sum that is too large cannot come back down. What is skipped there could not have fitted.',
      use: 'Up to about 25 invoices. It needs hardly any memory and also says which invoices were paid.',
      views: { invoices: { type: 'row', label: 'invoices: paid or left out', index: false }, sum: { type: 'map', label: 'this selection' } },
      *steps({ invoices, paid }) {
        const n = invoices.length, all = 2 ** n
        let tried = 0, found = null
        yield { at: 'begin', say: `Looked for: invoices that make exactly ${paid}. Decide one after the other whether it belongs to them. That gives ${all} selections.`, vars: { left: paid }, invoices: { cells: invoices }, sum: { pairs: [['paid', paid]] } }
        function* reach(i, left, taken) {
          const over = left < 0, done = left === 0
          if (done || over || i === n) {
            tried++
            const sum = paid - left
            if (done) found = taken
            yield { at: done ? 'found' : 'back', say: done ? `${plus(taken.map((t) => invoices[t]))} = ${sum}. That is what was paid.` : `${plus(taken.map((t) => invoices[t]))}${taken.length > 1 ? ` = ${sum}` : ''}. ${over ? 'That is too much, so add nothing more. Go back.' : `No invoice is left and ${left} ${left === 1 ? 'is' : 'are'} missing. Go back.`}`, vars: { left }, invoices: { cells: invoices, tone: { [done ? 'good' : over ? 'bad' : 'pair']: taken, gone: range(0, i).filter((t) => !taken.includes(t)) } }, sum: { pairs: [['paid', paid], ['sum', sum]], tone: { [done ? 'good' : over ? 'bad' : 'pair']: ['sum'] } } }
            return done
          }
          return (yield* reach(i + 1, left - invoices[i], [...taken, i])) || (yield* reach(i + 1, left, taken))
        }
        const answer = yield* reach(0, paid, [])
        yield { at: 'end', say: `${answer ? 'The answer is true' : 'No selection fits, so the answer is false'}, after ${tried} ${tried === 1 ? 'try' : 'tries'}. Each further invoice can double this number.`, vars: {}, invoices: { cells: invoices, tone: { good: found ?? [] } }, sum: { pairs: [['paid', paid]], tone: { [answer ? 'good' : 'bad']: ['paid'] } } }
        return answer
      },
      code: {
        python: `
def can_be_sum(invoices, paid):
    def reach(i, left):
        if left == 0:
            return True                          #@ found
        if left < 0 or i == len(invoices):
            return False                         #@ back
        return reach(i + 1, left - invoices[i]) or reach(i + 1, left)

    return reach(0, paid)                        #@ begin end
`,
        js: `
function canBeSum(invoices, paid) {
  function reach(i, left) {
    if (left === 0) return true;                 //@ found
    if (left < 0 || i === invoices.length) return false;   //@ back
    return reach(i + 1, left - invoices[i]) || reach(i + 1, left);
  }
  return reach(0, paid);                         //@ begin end
}
`,
        java: `
class Solution {
  static boolean canBeSum(long[] invoices, long paid) {
    return reach(invoices, 0, paid);             //@ begin end
  }

  static boolean reach(long[] invoices, int i, long left) {
    if (left == 0) return true;                  //@ found
    if (left < 0 || i == invoices.length) return false;   //@ back
    return reach(invoices, i + 1, left - invoices[i]) || reach(invoices, i + 1, left);
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool reach(const vector<long long>& invoices, size_t i, long long left) {
  if (left == 0) return true;                    //@ found
  if (left < 0 || i == invoices.size()) return false;   //@ back
  return reach(invoices, i + 1, left - invoices[i]) || reach(invoices, i + 1, left);
}

bool canBeSum(const vector<long long>& invoices, long long paid) {
  return reach(invoices, 0, paid);               //@ begin end
}
`,
      },
    },
    {
      id: 'remember-one-half',
      name: 'Remember all sums of one half',
      time: 'O(2^(n/2))', space: 'O(2^(n/2))',
      cost: 'Each half has 20 invoices and about a million sums. Both lists are stored, and each sum on the right looks for its partner on the left. That replaces a trillion tries.',
      idea: [
        'Cut the invoices into a left and a right half. Every selection is a part of the left half and a part of the right half, and each part may be empty. This is called **meet in the middle**.',
        'Put all sums of the left half into a set. Then go through the sums of the right half. If one of them is `s`, the left half has to give exactly `paid − s`. Whether it can, the set says in one look.',
      ],
      right: 'If there is a selection, its right part comes up in the walk, and its left part is in the set with exactly the missing amount. The other way round, a hit gives two parts that have no invoice in common, because they come from different halves. So together they are a real selection.',
      use: 'When there are too many selections to try, but few enough numbers that half of them can be tried. The same cut helps with paths, with locks and with other puzzles that can be entered from both ends.',
      views: { invoices: { type: 'row', label: 'invoices, cut into two halves', index: false }, sums: { type: 'set', label: 'all sums of the left half' } },
      *steps({ invoices, paid }) {
        const n = invoices.length, half = n >> 1, left = partsOf(invoices, range(0, half)), right = partsOf(invoices, range(half, n))
        const halves = half ? { left: [0, half - 1], right: [half, n - 1] } : { right: [0, n - 1] }
        const draw = (cells, tone = {}, sums = {}) => ({ invoices: { cells: invoices, span: halves, tone }, sums: { cells, tone: sums } })
        yield { at: 'cut', say: `Looked for: invoices that make ${paid}. Each of them lies in the left half or in the right one. So look for two parts that fit together. One may be empty.`, vars: {}, ...draw([0]) }
        let sums = [0]
        for (let i = 0; i < half; i++) {
          sums = [...new Set([...sums, ...sums.map((s) => s + invoices[i])])]
          yield { at: 'left', say: `Invoice ${invoices[i]}: each sum so far gets a second one that is ${invoices[i]} larger. That makes ${sums.length} different sums.`, vars: {}, ...draw(sums, { now: [i] }, { good: sums.filter((s) => s >= invoices[i] && sums.includes(s - invoices[i])) }) }
        }
        let looks = 0
        for (const [s, part] of right) {
          const need = paid - s, hit = left.get(need)
          looks++
          const taken = part.map((i) => invoices[i])
          if (hit) {
            yield { at: ['ask', 'found'], say: `${taken.length ? `Right part ${plus(taken)}${taken.length > 1 ? ` = ${s}` : ''}` : 'Nothing from the right'}: ${need} ${need === 1 ? 'is' : 'are'} missing, and the left half has it${hit.length ? `, as ${plus(hit.map((i) => invoices[i]))}` : ', by paying nothing there'}. The answer is true.`, vars: { s, need }, ...draw(sums, { good: [...hit, ...part] }, { good: [need] }) }
            return true
          }
          yield { at: 'ask', say: `${taken.length ? `Right part ${plus(taken)}${taken.length > 1 ? ` = ${s}` : ''}` : 'Nothing from the right'}: ${need < 0 ? 'that alone is too much.' : `${need} ${need === 1 ? 'is' : 'are'} missing. The left half has no such sum.`}`, vars: { s, need }, ...draw(sums, { [need < 0 ? 'bad' : 'now']: part }) }
        }
        yield { at: 'end', say: `No right part has a left part that fits. ${left.size} sums on the left and ${looks} on the right cover all ${2 ** n} selections, so the answer is false.`, vars: {}, ...draw(sums) }
        return false
      },
      code: {
        python: `
def can_be_sum(invoices, paid):
    half = len(invoices) // 2                    #@ cut
    known = {0}
    for x in invoices[:half]:
        known |= {s + x for s in known}          #@ left
    right = [0]
    for x in invoices[half:]:
        right += [s + x for s in right]
    for s in right:
        if paid - s in known:                    #@ ask
            return True                          #@ found
    return False                                 #@ end
`,
        js: `
function canBeSum(invoices, paid) {
  const half = invoices.length >> 1;             //@ cut
  const known = new Set(sumsOf(invoices.slice(0, half)));   //@ left
  for (const s of sumsOf(invoices.slice(half))) {
    if (known.has(paid - s)) return true;        //@ ask found
  }
  return false;                                  //@ end
}

function sumsOf(invoices) {
  const sums = [0];
  for (const x of invoices) {
    const count = sums.length;
    for (let i = 0; i < count; i++) sums.push(sums[i] + x);   //@ left
  }
  return sums;
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean canBeSum(long[] invoices, long paid) {
    int half = invoices.length / 2;              //@ cut
    Set<Long> known = new HashSet<>();
    for (long s : sumsOf(invoices, 0, half)) known.add(s);   //@ left
    for (long s : sumsOf(invoices, half, invoices.length)) {
      if (known.contains(paid - s)) return true;   //@ ask found
    }
    return false;                                //@ end
  }

  static long[] sumsOf(long[] invoices, int from, int to) {
    long[] sums = new long[1 << (to - from)];
    int count = 1;
    for (int k = from; k < to; k++) {
      for (int i = 0; i < count; i++) sums[count + i] = sums[i] + invoices[k];   //@ left
      count *= 2;
    }
    return sums;
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

vector<long long> sumsOf(const vector<long long>& invoices, size_t from, size_t to) {
  vector<long long> sums = {0};
  for (size_t k = from; k < to; k++) {
    size_t count = sums.size();
    for (size_t i = 0; i < count; i++) sums.push_back(sums[i] + invoices[k]);   //@ left
  }
  return sums;
}

bool canBeSum(const vector<long long>& invoices, long long paid) {
  size_t half = invoices.size() / 2;             //@ cut
  vector<long long> left = sumsOf(invoices, 0, half);
  unordered_set<long long> known(left.begin(), left.end());   //@ left
  for (long long s : sumsOf(invoices, half, invoices.size())) {
    if (known.count(paid - s)) return true;      //@ ask found
  }
  return false;                                  //@ end
}
`,
      },
    },
    {
      id: 'two-sorted-halves',
      name: 'Sort both halves and close in from two ends',
      time: 'O(2^(n/2))', space: 'O(2^(n/2))',
      cost: 'About a million sums on each side, and each step of the walk drops one of them for good. Plain sorted lists take much less room than a hash set.',
      idea: [
        'List the sums of both halves in rising order. No real sort is needed for that: with one more invoice there are the old sums and the same sums a bit larger, both in order already, and they are merged like a zip.',
        'Start with the smallest left sum and the largest right sum. If they make too much, drop the right one, if they make too little, drop the left one. Go on until they fit or one side is empty.',
      ],
      right: 'If the smallest left sum that remains is too much together with a right sum, all other left sums are too much with it as well. So this right sum can be dropped without trying it further. The same holds for a left sum that is too little even with the largest right one. No pair that fits is ever lost.',
      use: 'When memory is short, or when the question is which sum comes closest to the payment. A set can only say yes or no, but this walk passes by the nearest sums.',
      views: { left: { type: 'row', label: 'sums of the left half, rising', index: false }, right: { type: 'row', label: 'sums of the right half, rising', index: false } },
      *steps({ invoices, paid }) {
        const n = invoices.length, half = n >> 1, parts = { left: partsOf(invoices, range(0, half)), right: partsOf(invoices, range(half, n)) }, sums = { left: [0], right: [0] }
        const row = (side, state = {}) => ({ cells: sums[side], ...state })
        yield { at: 'cut', say: `Looked for: a part of ${half ? words(invoices.slice(0, half)) : 'nothing'} and a part of ${words(invoices.slice(half))} that make ${paid} together. Both sides begin with the sum 0, for taking nothing.`, vars: {}, left: row('left'), right: row('right') }
        for (const [side, places] of [['left', range(0, half)], ['right', range(half, n)]]) {
          for (const i of places) {
            const x = invoices[i], old = sums[side], next = []
            let a = 0, b = 0
            const fresh = []
            while (b < old.length) { if (a < old.length && old[a] <= old[b] + x) next.push(old[a++]); else { fresh.push(next.length); next.push(old[b++] + x) } }
            sums[side] = next
            yield { at: 'merge', say: `Invoice ${x} on the ${side}: ${old.length === 1 ? `next to 0 there is now ${x}` : `merge ${old.length} old sums with the same ones plus ${x}`}.`, vars: {}, left: row('left', side === 'left' ? { tone: { good: fresh } } : {}), right: row('right', side === 'right' ? { tone: { good: fresh } } : {}) }
          }
        }
        const { left, right } = sums
        let i = 0, j = right.length - 1
        while (i < left.length && j >= 0) {
          const a = left[i], b = right[j], sum = a + b, hit = sum === paid
          const draw = (tone) => ({ left: row('left', { at: { i }, tone: { gone: range(0, i), [sum < paid ? tone : 'now']: [i] } }), right: row('right', { at: { j }, tone: { gone: range(j + 1, right.length), [sum > paid ? tone : 'now']: [j] } }) })
          if (hit) {
            const taken = [...parts.left.get(a), ...parts.right.get(b)].map((k) => invoices[k])
            yield { at: ['add', 'found'], say: `${a} + ${b} = ${sum}. That is what was paid, for example as ${plus(taken)}. The answer is true.`, vars: { sum }, left: row('left', { at: { i }, tone: { gone: range(0, i), good: [i] } }), right: row('right', { at: { j }, tone: { gone: range(j + 1, right.length), good: [j] } }) }
            return true
          }
          yield { at: ['add', sum < paid ? 'more' : 'less'], say: sum > paid ? `${a} + ${b} = ${sum} is too much. No left sum below ${a} is left, so ${b} never fits. Drop it.` : `${a} + ${b} = ${sum} is too little. No right sum above ${b} is left, so ${a} never fits. Drop it.`, vars: { sum }, ...draw('bad') }
          if (sum < paid) i++
          else j--
        }
        yield { at: 'end', say: `One side is empty. The ${left.length} + ${right.length} sums stood for all ${2 ** n} selections, and none fits. The answer is false.`, vars: {}, left: row('left', { tone: { gone: range(0, i) } }), right: row('right', { tone: { gone: range(j + 1, right.length) } }) }
        return false
      },
      code: {
        python: `
def can_be_sum(invoices, paid):
    half = len(invoices) // 2                    #@ cut
    left, right = sums_of(invoices[:half]), sums_of(invoices[half:])
    i, j = 0, len(right) - 1
    while i < len(left) and j >= 0:
        total = left[i] + right[j]               #@ add
        if total == paid:
            return True                          #@ found
        if total < paid:
            i += 1                               #@ more
        else:
            j -= 1                               #@ less
    return False                                 #@ end

def sums_of(invoices):
    sums = [0]
    for x in invoices:
        # two sorted runs: Python's sort only merges them
        sums = sorted(sums + [s + x for s in sums])   #@ merge
    return sums
`,
        js: `
function canBeSum(invoices, paid) {
  const half = invoices.length >> 1;             //@ cut
  const left = sumsOf(invoices.slice(0, half)), right = sumsOf(invoices.slice(half));
  let i = 0, j = right.length - 1;
  while (i < left.length && j >= 0) {
    const sum = left[i] + right[j];              //@ add
    if (sum === paid) return true;               //@ found
    if (sum < paid) i++;                         //@ more
    else j--;                                    //@ less
  }
  return false;                                  //@ end
}

function sumsOf(invoices) {
  let sums = [0];
  for (const x of invoices) {
    const next = [];
    let a = 0, b = 0;
    while (b < sums.length) {
      if (a < sums.length && sums[a] <= sums[b] + x) next.push(sums[a++]);   //@ merge
      else next.push(sums[b++] + x);             //@ merge
    }
    sums = next;
  }
  return sums;
}
`,
        java: `
class Solution {
  static boolean canBeSum(long[] invoices, long paid) {
    int half = invoices.length / 2;              //@ cut
    long[] left = sumsOf(invoices, 0, half);
    long[] right = sumsOf(invoices, half, invoices.length);
    int i = 0, j = right.length - 1;
    while (i < left.length && j >= 0) {
      long sum = left[i] + right[j];             //@ add
      if (sum == paid) return true;              //@ found
      if (sum < paid) i++;                       //@ more
      else j--;                                  //@ less
    }
    return false;                                //@ end
  }

  static long[] sumsOf(long[] invoices, int from, int to) {
    long[] sums = {0};
    for (int k = from; k < to; k++) {
      long[] next = new long[2 * sums.length];
      int a = 0, b = 0;
      while (b < sums.length) {
        long larger = sums[b] + invoices[k];
        if (a < sums.length && sums[a] <= larger) next[a + b] = sums[a++];   //@ merge
        else next[a + b++] = larger;             //@ merge
      }
      sums = next;
    }
    return sums;
  }
}
`,
        cpp: `
#include <algorithm>
#include <iterator>
#include <vector>
using namespace std;

vector<long long> sumsOf(const vector<long long>& invoices, size_t from, size_t to) {
  vector<long long> sums = {0};
  for (size_t k = from; k < to; k++) {
    vector<long long> larger = sums, next;
    for (long long& s : larger) s += invoices[k];
    merge(sums.begin(), sums.end(), larger.begin(), larger.end(), back_inserter(next));   //@ merge
    sums = next;
  }
  return sums;
}

bool canBeSum(const vector<long long>& invoices, long long paid) {
  size_t half = invoices.size() / 2;             //@ cut
  vector<long long> left = sumsOf(invoices, 0, half);
  vector<long long> right = sumsOf(invoices, half, invoices.size());
  int i = 0, j = (int)right.size() - 1;
  while (i < (int)left.size() && j >= 0) {
    long long sum = left[i] + right[j];          //@ add
    if (sum == paid) return true;                //@ found
    if (sum < paid) i++;                         //@ more
    else j--;                                    //@ less
  }
  return false;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always takes the largest invoice that still fits',
      js: `
function canBeSum(invoices, paid) {
  let left = paid;
  for (const x of [...invoices].sort((a, b) => b - a)) if (x <= left) left -= x;
  return left === 0;
}
`,
    },
    {
      name: 'Pays the same invoice several times',
      js: `
function canBeSum(invoices, paid) {
  const seen = new Set([0]), open = [0];
  while (open.length && seen.size < 200000) {
    const s = open.pop();
    if (s === paid) return true;
    for (const x of invoices) if (s + x <= paid && !seen.has(s + x)) { seen.add(s + x); open.push(s + x); }
  }
  return false;
}
`,
    },
    {
      name: 'Finds only invoices that stand side by side',
      js: `
function canBeSum(invoices, paid) {
  for (let i = 0; i < invoices.length; i++) {
    let sum = 0;
    for (let j = i; j < invoices.length; j++) { sum += invoices[j]; if (sum === paid) return true; }
  }
  return false;
}
`,
    },
    {
      name: 'Wants at least one invoice from each half',
      js: `
function canBeSum(invoices, paid) {
  const half = invoices.length >> 1;
  const sums = (list) => list.reduce((all, x) => [...all, ...all.map((s) => s + x)], [0]).filter((s) => s > 0);
  const known = new Set(sums(invoices.slice(0, half).slice(0, 12)));
  return sums(invoices.slice(half).slice(0, 12)).some((s) => known.has(paid - s));
}
`,
    },
  ],
  mistakes: [
    { title: 'Being greedy', text: 'Taking the largest invoice that still fits feels natural, but it can leave a rest that nothing fills. Then a smaller first choice would have been right, and only trying both ways shows it.', wrong: 'Always takes the largest invoice that still fits', shows: { invoices: [6, 5, 5], paid: 10 } },
    { title: 'Forgetting the empty part', text: 'All paid invoices can lie in one half. So 0 has to be among the sums of both sides. It is the sum of taking nothing there.', wrong: 'Wants at least one invoice from each half', shows: { invoices: [8, 2], paid: 8 } },
    { title: 'Using an invoice twice', text: 'If the sums grow in the same list that is walked through, a new sum can get the same invoice once more. Fix the length before you add, or build the larger sums in a list of their own.', wrong: 'Pays the same invoice several times', shows: { invoices: [4, 9], paid: 8 } },
    { title: 'Making a table of all sums', text: 'For small amounts a table with one mark for each sum is the right tool. Here a single invoice can be 100,000,000,000,000 cents, and a table that long fits into no memory. The number of invoices is what is small.' },
    { title: 'Cutting very unevenly', text: 'With 10 and 30 invoices the larger part still has a billion sums. The work follows the larger part, so both should have the same length, give or take one.' },
  ],
  questions: [
    { q: 'Why is half the length so much less than half the work?', a: 'Because each invoice doubles the work. Taking away 20 of 40 halves it twenty times, from a trillion to a million. Doing that twice, once for each side, is still only two million.' },
    { q: 'Would three or four parts be even better?', a: 'Not in this way. With three parts you would have to try all pairs of two parts against the third, and that is more again. Four parts help to save memory: the sums of two of them can be produced in order without storing them.' },
    { q: 'How do I find out which invoices were paid?', a: 'Store with every sum of the left half how it came about, for example as a number whose bits say which invoices are in it. On a hit, both numbers together name the invoices.' },
    { q: 'When is the table over all sums the better choice?', a: 'When the sum is small and there are many numbers, say 200 numbers and sums up to 10,000. The table grows with the sum, the two halves grow with the number of numbers. Look at the limits to see which of them is small.' },
    { q: 'What if amounts can be negative, such as credit notes?', a: 'Both ways with halves stay right. For the merge a negative amount makes the new sums smaller, not larger, so the loop has to run until both lists are used up. Only the first way must no longer stop when a sum is too large.' },
  ],
}
