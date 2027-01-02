const P = 1000000007
const count = (k, one, many = `${one}s`) => `${k.toLocaleString('en-US')} ${k === 1 ? one : many}`
const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const pick = (n, k) => upTo(k).reduce((c, i) => (c * (n - i)) / (i + 1), 1)
const base2 = (x, wide) => [...x.toString(2).padStart(wide, '0')]
const BOWLS = { type: 'grid', label: '* any digit, = fixed, < up to the limit', look: 'table' }
// The bowls in base two: `stay` of them have the 1 of the limit at place b, `below` have a 0 there
function picture(most, b, stay, below) {
  const wide = most.toString(2).length, limit = base2(most, wide), at = wide - 1 - b, rows = [limit], tone = { now: [[0, at]], kept: [], pair: [], good: [] }
  for (const i of upTo(stay + below)) {
    const falls = i >= stay, last = falls && i === stay + below - 1
    rows.push(limit.map((x, c) => (c < at ? x : c === at ? (falls ? '0' : '1') : falls ? (last ? '=' : '*') : '<')))
    tone[falls ? 'pair' : 'kept'].push([i + 1, at])
    if (last) tone.good.push(...upTo(wide - 1 - at).map((c) => [i + 1, at + 1 + c]))
  }
  return { rows, top: upTo(wide).map((c) => String(2 ** (wide - 1 - c))), left: ['limit', ...upTo(stay + below).map((i) => String(i))], tone }
}

export default {
  rank: 23031,
  title: 'How many starts are lost',
  known: ['Nim', 'Digit DP'],
  also: ['count losing nim positions', 'xor of n numbers equals zero', 'count tuples with xor zero', 'bounded xor counting'],
  level: 'hard',
  sections: ['dp-advanced', 'bits'],
  parts: { games: 'nim', 'dp-advanced': 'digit-dp', bits: 'xor-with-more' },
  tags: ['game theory', 'counting', 'bit tricks', 'dynamic programming', 'remainders'],
  topics: [],
  about: 'Bowls of peas stand in a row, and two children take from them in turns. Count the ways to fill the bowls with which the one who begins has lost.',

  task: [
    'At a school fête `bowls` bowls stand in a row. You fill each of them with 0 to `most` peas.',
    'Then two children play. In a turn a child takes **at least one pea out of one bowl**, as many as it likes, or all that are in it. Whoever takes the last pea wins. So a child that finds only empty bowls has lost. Both play as well as they can.',
    'In how many ways can you fill the bowls so that the child who begins loses? The bowls have fixed places, so 1 and 2 peas are another way than 2 and 1. Return the remainder when this number is divided by 1,000,000,007.',
  ],
  call: {
    name: 'lostStarts',
    takes: {
      bowls: { type: 'int', label: 'Bowls', min: 1, max: 100, most: 6 },
      most: { type: 'long', label: 'Most peas in a bowl', min: 1, max: 1000000000000000, most: 31 },
    },
    gives: 'int',
  },
  examples: [
    { in: { bowls: 3, most: 5 }, out: 28, why: 'One way is all empty. In 15 ways two bowls are equal and the third is empty. The other 12 are the six orders of 1, 2, 3 and the six orders of 1, 4, 5.' },
    { in: { bowls: 4, most: 2 }, out: 21, why: 'With up to 2 peas the bowls have to go in pairs: an even number of ones, and an even number of twos. That leaves 1 way without a pea, 12 with one pair, and 8 with two.' },
    { in: { bowls: 5, most: 12 }, out: 23221, why: 'There are 371,293 ways to fill five bowls. About one in sixteen is lost for the child who begins.' },
  ],
  limits: [
    { is: '1 to 100 bowls', so: 'All fillings together are a number with up to 1,500 digits. So take remainders all the way, after every product.' },
    { is: 'Up to 1,000,000,000,000,000 peas in a bowl', so: 'No loop over the numbers of peas comes to an end. The limit has 50 digits in base two, and a loop over those is short.' },
  ],
  hints: [
    'Write the numbers of peas in base two, one below the other. The start is lost if every column holds an even number of ones. Why can the child who begins always spoil that, but never restore it?',
    'Look at the largest digit of the limit. A bowl that has a 0 where the limit has a 1 may have any digits after that. How many ways do all the other bowls leave for this one?',
    'Go through the ones of the limit from the largest. Ask at each how many bowls have a 0 there for the first time. If nobody has, all of them still have the digits of the limit, and you go on.',
  ],
  asks: {
    views: { bowls: { type: 'grid', label: 'three bowls in base two', look: 'table' } },
    *steps() {
      const rows = (list) => list.map((x) => base2(x, 3)), view = (list, tone) => ({ rows: rows(list), top: ['4', '2', '1'], left: list.map((x) => (x === 1 ? '1 pea' : `${x} peas`)), tone })
      yield { say: 'Say the bowls hold 1, 4 and 5 peas. In base two every column has an even number of ones.', bowls: view([1, 4, 5], { kept: [[0, 2], [2, 2]], pair: [[1, 0], [2, 0]] }) }
      yield { say: 'The child who begins has to change one bowl, and then some column is odd. Here 3 of the 5 peas are taken.', bowls: view([1, 4, 2], { bad: [[1, 0], [2, 1], [0, 2]] }) }
      yield { say: 'The other child takes from the bowl with a one in the largest odd column, and makes all columns even again.', bowls: view([1, 3, 2], { now: [[1, 0], [1, 1], [1, 2]] }) }
      yield { say: 'So it goes on until all bowls are empty, and then it is the turn of the child who began.', bowls: view([0, 0, 0], { bad: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]] }) }
      yield { say: 'With 2, 3 and 4 peas the largest column is odd. The child who begins mends it: 1 pea instead of 4. That start is won.', bowls: view([2, 3, 4], { bad: [[2, 0]] }) }
      yield { say: 'Of the 216 ways to fill three bowls with up to 5 peas, 28 have only even columns. Return 28.', bowls: view([1, 4, 5], { good: [[0, 2], [2, 2], [1, 0], [2, 0]] }) }
    },
  },
  hidden: [
    { name: 'One bowl', in: { bowls: 1, most: 6 }, breaks: 'Going on to smaller digits with a single bowl at the limit. Only the empty bowl is lost for the one who begins.', catches: ['Goes on with an odd number at the limit'] },
    { name: 'Two bowls', in: { bowls: 2, most: 9 }, breaks: 'Forgetting that both bowls may be full. They have to be equal, and there are 10 ways for that, from 0 and 0 to 9 and 9.', catches: ['Forgets that all bowls may be at the limit'] },
    { name: 'One pea at most', in: { bowls: 5, most: 1 }, breaks: 'Forgetting that the number of ones has to be even. With one, three or five peas the child who begins wins, and 16 of the 32 ways are left.', catches: ['Forgets that the ones have to cancel'] },
    { name: 'A limit of only ones', in: { bowls: 4, most: 7 }, breaks: 'Letting each bowl choose freely. Three bowls may hold anything, and then the fourth one is fixed.', catches: ['Lets every bowl below the limit choose freely'] },
    { name: 'One digit of the limit is a 1', in: { bowls: 3, most: 8 }, breaks: 'Rounding the limit up to 15. A bowl with the 8 in it has no room for anything more.', catches: ['Rounds the limit up to a full set of digits'] },
    { name: 'Two bowls at the limit, two below', in: { bowls: 4, most: 12 }, breaks: 'Counting fillings with one or three bowls that reach 8. The ones in that column would not cancel out.', catches: ['Forgets that the ones have to cancel'] },
    { name: 'Two bowls, largest limit', size: 1000000000000000, make: (r, n) => ({ bowls: 2, most: n }), want: () => 993000008, breaks: 'A loop over the numbers of peas. The answer is one more than the limit, and then the remainder.', catches: ['every-xor', 'Forgets that all bowls may be at the limit'] },
    { name: 'Three bowls, largest limit', size: 1000000000000000, make: (r, n) => ({ bowls: 3, most: n }), want: () => 55310993, breaks: 'Going on after the first digit with an odd number of bowls. All three would have a one there.', catches: ['every-xor', 'Goes on with an odd number at the limit'] },
    { name: 'A hundred bowls, 50,000 peas', size: 50000, make: (r, n) => ({ bowls: 100, most: n }), want: () => 141975351, breaks: 'Counting for every single XOR value. 65,536 of them times 50,001 numbers of peas, and that for each bowl.', catches: ['every-xor'] },
    { name: 'A hundred bowls, limit of only ones', size: 562949953421311, make: (r, n) => ({ bowls: 100, most: n }), want: () => 746667025, breaks: 'Multiplying remainders as rounded numbers. The product of two of them has up to 18 digits.', catches: ['every-xor', 'Multiplies with rounded numbers'] },
    { name: 'A hundred bowls, a single one', size: 562949953421312, make: (r, n) => ({ bowls: 100, most: n }), want: () => 782571969, breaks: 'Rounding the limit up. It is only one more than before, and each new filling has a bowl with exactly this number in it.', catches: ['every-xor', 'Rounds the limit up to a full set of digits'] },
    { name: 'Ninety-nine bowls, largest limit', size: 1000000000000000, make: (r, n) => ({ bowls: 99, most: n }), want: () => 288960357, breaks: 'Adding the filling in which all bowls are at the limit. With an odd number of bowls that one is won.', catches: ['every-xor', 'Goes on with an odd number at the limit'] },
    { name: 'Largest size', size: 1000000000000000, make: (r, n) => ({ bowls: 100, most: n }), want: () => 795550477, breaks: 'A table over XOR values. It would need entries for more than a million billion numbers.', catches: ['every-xor', 'Forgets that the ones have to cancel'] },
  ],
  random: (r, n) => (n ? { bowls: r.int(1, Math.min(100, n)), most: r.int(Math.max(1, n >> 1), n) } : { bowls: r.int(1, 6), most: r.int(1, 15) }),
  worst: (n) => ({ bowls: Math.min(100, n), most: n }),

  approaches: [
    {
      id: 'every-xor',
      name: 'Count the ways for every XOR',
      time: 'O(n · m²)', space: 'O(m)', growth: false,
      cost: 'n is the number of bowls, m the most peas in one. After each bowl up to 2m different XOR values are known, and each of them meets m + 1 numbers of peas. With 50,000 peas that is more than 3 billion sums for one bowl.',
      idea: [
        'The child who begins loses if the **XOR** of all bowls is 0: written in base two, each column has an even number of ones.',
        'Add one bowl after the other. For each XOR that the bowls so far can have, keep in how many ways it comes about. A new bowl with p peas turns x into x XOR p.',
        'After the last bowl look up the ways for 0.',
      ],
      right: 'If all columns are even, a child changes one bowl and with it at least one column, so afterwards something is odd. If something is odd, take a bowl with a one in the largest odd column and flip all odd columns in it. Its number gets smaller, so that is a turn, and all columns are even. So one child always leaves even columns to the other, and with all bowls empty the other one has lost. The counting leaves out no filling, as every number of peas is tried for every bowl.',
      use: 'For small limits, and if each bowl has a limit or a rule of its own.',
      views: { ways: { type: 'map', label: 'XOR so far → ways' } },
      *steps({ bowls, most }) {
        let ways = new Map([[0, 1]])
        yield { at: 'start', say: 'Without a bowl the XOR is 0, in one way.', vars: {}, ways: { pairs: new Map(ways) } }
        for (const i of upTo(bowls)) {
          const next = new Map()
          for (const [x, w] of ways) for (const p of upTo(most + 1)) next.set(x ^ p, (next.get(x ^ p) ?? 0) + w)
          ways = next
          const sorted = new Map([...ways].sort((a, b) => a[0] - b[0]).slice(0, 12)), more = ways.size - sorted.size
          yield { at: 'add', say: `Bowl ${i + 1}: every XOR so far meets 0 to ${most} peas. ${count((most + 1) ** (i + 1), 'filling')} now, with ${count(ways.size, 'different XOR', 'different XORs')}.${more > 0 ? ` The first ${sorted.size} are shown.` : ''}`, vars: { i }, ways: { pairs: sorted, tone: { pair: [0] } } }
        }
        yield { at: 'done', say: `The XOR is 0 in ${count(ways.get(0), 'way')}. Return ${ways.get(0)}.`, vars: {}, ways: { pairs: new Map([...ways].sort((a, b) => a[0] - b[0]).slice(0, 12)), tone: { good: [0] } } }
        return ways.get(0) % P
      },
      code: {
        python: `
def lost_starts(bowls, most):
    P = 1_000_000_007
    ways = {0: 1}                                     #@ start
    for _ in range(bowls):
        following = {}
        for x, w in ways.items():
            for peas in range(most + 1):
                y = x ^ peas
                following[y] = (following.get(y, 0) + w) % P   #@ add
        ways = following
    return ways[0]                                    #@ done
`,
        js: `
function lostStarts(bowls, most) {
  const P = 1000000007;
  let ways = new Map([[0, 1]]);                       //@ start
  for (let i = 0; i < bowls; i++) {
    const next = new Map();
    for (const [x, w] of ways) {
      for (let peas = 0; peas <= most; peas++) {
        const y = x ^ peas;
        next.set(y, ((next.get(y) ?? 0) + w) % P);    //@ add
      }
    }
    ways = next;
  }
  return ways.get(0);                                 //@ done
}
`,
        java: `
import java.util.HashMap;
import java.util.Map;

class Solution {
  static int lostStarts(int bowls, long most) {
    final int P = 1_000_000_007;
    Map<Long, Integer> ways = new HashMap<>();
    ways.put(0L, 1);                                  //@ start
    for (int i = 0; i < bowls; i++) {
      Map<Long, Integer> next = new HashMap<>();
      for (Map.Entry<Long, Integer> e : ways.entrySet()) {
        for (long peas = 0; peas <= most; peas++) {
          next.merge(e.getKey() ^ peas, e.getValue(), (a, b) -> (a + b) % P);   //@ add
        }
      }
      ways = next;
    }
    return ways.get(0L);                              //@ done
  }
}
`,
        cpp: `
#include <unordered_map>
using namespace std;

int lostStarts(int bowls, long long most) {
  const int P = 1000000007;
  unordered_map<long long, int> ways = {{0, 1}};      //@ start
  for (int i = 0; i < bowls; i++) {
    unordered_map<long long, int> next;
    for (auto& [x, w] : ways) {
      for (long long peas = 0; peas <= most; peas++) {
        int& sum = next[x ^ peas];
        sum = (sum + w) % P;                          //@ add
      }
    }
    ways = next;
  }
  return ways[0];                                     //@ done
}
`,
      },
    },
    {
      id: 'first-below-the-limit',
      name: 'Where does the first bowl fall below the limit?',
      time: 'O(n² + n · log m)', space: 'O(n)', growth: false,
      cost: 'The limit has up to 50 digits in base two. For each one in it there are n sums, one for every number of bowls that fall below. The n² are the sums for the numbers of choices.',
      idea: [
        'Go through the ones of the limit from the largest digit down. As long as all bowls have the same digits as the limit, ask at each one: k bowls have a **0** there and fall below the limit, the other n − k have a **1** and stay at it. The ones have to cancel, so n − k is even.',
        'A bowl that has fallen below may have any digits from there on, 2^b ways at the place b. But one of them has to mend all the columns behind, and it can do that in **exactly one way**. So k bowls give 2^b to the power of k − 1. A bowl that stays has `low` ways: from 0 up to what the limit has behind this place.',
        'If nobody falls below, all bowls have a one here. With an odd number of bowls that is the end. With an even number go on to the next one. At last all bowls are equal to the limit, and that is one more way.',
      ],
      right: 'Each filling with XOR 0 is counted at one place only: the first where some bowl has a 0 and the limit a 1. Before that all bowls have the digits of the limit, and where the limit has a 0 nobody can have a 1 yet. Behind that place the other bowls are chosen freely, and the last of the k bowls takes the XOR of all their digits. It may, as it has no limit any more. Only the filling in which all are equal to the limit has no such place, so it is added at the end.',
      use: 'For counting numbers up to a limit by their XOR. With another XOR than 0 as the goal only the parity at each place changes.',
      views: { bowls: BOWLS },
      *steps({ bowls, most }) {
        let sum = 0
        const wide = most.toString(2).length
        yield { at: 'choose', say: `The limit ${most} is ${most.toString(2)} in base two. ${bowls === 1 ? 'There is one bowl.' : `Of ${bowls} bowls, k can be picked in ${upTo(bowls + 1).map((k) => pick(bowls, k)).join(', ')} ways.`}`, vars: {}, bowls: { rows: [base2(most, wide)], top: upTo(wide).map((c) => String(2 ** (wide - 1 - c))), left: ['limit'] } }
        for (let b = wide - 1; b >= 0; b--) {
          if (!(most >> b & 1)) continue
          const free = 2 ** b, low = (most & (free - 1)) + 1
          for (let k = 1; k <= bowls; k++) {
            if ((bowls - k) % 2) continue
            const stay = bowls - k, all = pick(bowls, k) * free ** (k - 1) * low ** stay
            sum += all
            yield { at: ['place', 'add'], say: `Place ${free}: ${count(k, 'bowl falls', 'bowls fall')} below, ${stay} ${stay === 1 ? 'stays' : 'stay'}. ${[pick(bowls, k), ...(k > 1 ? [`${free}${k > 2 ? ` to the power of ${k - 1}` : ''}`] : []), ...(stay ? [`${low} to the power of ${stay}`] : [])].join(' · ')} is ${all.toLocaleString('en-US')}.`, vars: { free, low, sum }, bowls: picture(most, b, stay, k) }
          }
          if (bowls % 2) { yield { at: 'odd', say: `If all ${bowls} had a one at place ${free}, the ones would not cancel out. So this is the end. Return ${sum}.`, vars: { sum }, bowls: picture(most, b, bowls, 0) }; return sum % P }
        }
        yield { at: 'all', say: `One more way: all ${bowls} bowls are at the limit, with ${most} peas each. Return ${sum + 1}.`, vars: { sum }, bowls: { rows: upTo(bowls + 1).map(() => base2(most, wide)), top: upTo(wide).map((c) => String(2 ** (wide - 1 - c))), left: ['limit', ...upTo(bowls).map(String)], tone: { good: upTo(bowls).flatMap((i) => upTo(wide).map((c) => [i + 1, c])) } } }
        return (sum + 1) % P
      },
      code: {
        python: `
def lost_starts(bowls, most):
    P = 1_000_000_007
    choose = [1]                                      # ways to pick k of the bowls
    for _ in range(bowls):
        choose = [(x + y) % P for x, y in zip(choose + [0], [0] + choose)]   #@ choose
    total = 0
    for b in range(49, -1, -1):
        if not most >> b & 1:
            continue
        free = 1 << b
        low = (most & (free - 1)) + 1                 #@ place
        at = [1]                                      # at[j]: j bowls at the limit
        for j in range(bowls):
            at.append(at[j] * low % P)
        loose = 1                                     # free to the power of k - 1
        for k in range(1, bowls + 1):                 # k bowls fall below the limit
            if (bowls - k) % 2 == 0:
                total = (total + choose[k] * loose * at[bowls - k]) % P   #@ add
            loose = loose * free % P
        if bowls % 2 == 1:
            return total                              #@ odd
    return (total + 1) % P                            #@ all
`,
        js: `
function lostStarts(bowls, most) {
  const P = 1000000007n, limit = BigInt(most);
  let choose = [1n];                                  // ways to pick k of the bowls
  for (let i = 0; i < bowls; i++) {
    choose = [...choose, 0n].map((x, k) => (k ? x + choose[k - 1] : x) % P);   //@ choose
  }
  let sum = 0n;
  for (let b = 49n; b >= 0n; b--) {
    if ((limit >> b & 1n) === 0n) continue;
    const free = 1n << b, low = (limit & (free - 1n)) + 1n;   //@ place
    const at = [1n];                                  // at[j]: j bowls at the limit
    for (let j = 0; j < bowls; j++) at.push(at[j] * low % P);
    let loose = 1n;                                   // free to the power of k - 1
    for (let k = 1; k <= bowls; k++) {                // k bowls fall below the limit
      if ((bowls - k) % 2 === 0) {
        sum = (sum + choose[k] * loose % P * at[bowls - k]) % P;   //@ add
      }
      loose = loose * free % P;
    }
    if (bowls % 2 === 1) return Number(sum);          //@ odd
  }
  return Number((sum + 1n) % P);                      //@ all
}
`,
        java: `
class Solution {
  static int lostStarts(int bowls, long most) {
    final long P = 1_000_000_007;
    long[] choose = new long[bowls + 1];              // ways to pick k of the bowls
    choose[0] = 1;
    for (int i = 0; i < bowls; i++) {
      for (int k = bowls; k > 0; k--) choose[k] = (choose[k] + choose[k - 1]) % P;   //@ choose
    }
    long sum = 0;
    for (int b = 49; b >= 0; b--) {
      if ((most >> b & 1) == 0) continue;
      long free = 1L << b, low = ((most & (free - 1)) + 1) % P;   //@ place
      long[] at = new long[bowls + 1];                // at[j]: j bowls at the limit
      at[0] = 1;
      for (int j = 0; j < bowls; j++) at[j + 1] = at[j] * low % P;
      long loose = 1;                                 // free to the power of k - 1
      for (int k = 1; k <= bowls; k++) {              // k bowls fall below the limit
        if ((bowls - k) % 2 == 0) {
          sum = (sum + choose[k] * loose % P * at[bowls - k]) % P;   //@ add
        }
        loose = loose * (free % P) % P;
      }
      if (bowls % 2 == 1) return (int) sum;           //@ odd
    }
    return (int) ((sum + 1) % P);                     //@ all
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int lostStarts(int bowls, long long most) {
  const long long P = 1000000007;
  vector<long long> choose(bowls + 1);                // ways to pick k of the bowls
  choose[0] = 1;
  for (int i = 0; i < bowls; i++) {
    for (int k = bowls; k > 0; k--) choose[k] = (choose[k] + choose[k - 1]) % P;   //@ choose
  }
  long long sum = 0;
  for (int b = 49; b >= 0; b--) {
    if ((most >> b & 1) == 0) continue;
    long long free = 1LL << b, low = ((most & (free - 1)) + 1) % P;   //@ place
    vector<long long> at = {1};                       // at[j]: j bowls at the limit
    for (int j = 0; j < bowls; j++) at.push_back(at[j] * low % P);
    long long loose = 1;                              // free to the power of k - 1
    for (int k = 1; k <= bowls; k++) {                // k bowls fall below the limit
      if ((bowls - k) % 2 == 0) {
        sum = (sum + choose[k] * loose % P * at[bowls - k]) % P;   //@ add
      }
      loose = loose * (free % P) % P;
    }
    if (bowls % 2 == 1) return sum;                   //@ odd
  }
  return (sum + 1) % P;                               //@ all
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Forgets that all bowls may be at the limit', js: `
function lostStarts(bowls, most) {
  const P = 1000000007n, limit = BigInt(most);
  let choose = [1n];
  for (let i = 0; i < bowls; i++) {
    choose = [...choose, 0n].map((x, k) => (k ? x + choose[k - 1] : x) % P);
  }
  let sum = 0n;
  for (let b = 49n; b >= 0n; b--) {
    if ((limit >> b & 1n) === 0n) continue;
    const free = 1n << b, low = (limit & (free - 1n)) + 1n;
    const at = [1n];
    for (let j = 0; j < bowls; j++) at.push(at[j] * low % P);
    let loose = 1n;
    for (let k = 1; k <= bowls; k++) {
      if ((bowls - k) % 2 === 0) {
        sum = (sum + choose[k] * loose % P * at[bowls - k]) % P;
      }
      loose = loose * free % P;
    }
    if (bowls % 2 === 1) return Number(sum);
  }
  return Number(sum);
}
` },
    { name: 'Goes on with an odd number at the limit', js: `
function lostStarts(bowls, most) {
  const P = 1000000007n, limit = BigInt(most);
  let choose = [1n];
  for (let i = 0; i < bowls; i++) {
    choose = [...choose, 0n].map((x, k) => (k ? x + choose[k - 1] : x) % P);
  }
  let sum = 0n;
  for (let b = 49n; b >= 0n; b--) {
    if ((limit >> b & 1n) === 0n) continue;
    const free = 1n << b, low = (limit & (free - 1n)) + 1n;
    const at = [1n];
    for (let j = 0; j < bowls; j++) at.push(at[j] * low % P);
    let loose = 1n;
    for (let k = 1; k <= bowls; k++) {
      if ((bowls - k) % 2 === 0) {
        sum = (sum + choose[k] * loose % P * at[bowls - k]) % P;
      }
      loose = loose * free % P;
    }
  }
  return Number((sum + 1n) % P);
}
` },
    { name: 'Lets every bowl below the limit choose freely', js: `
function lostStarts(bowls, most) {
  const P = 1000000007n, limit = BigInt(most);
  let choose = [1n];
  for (let i = 0; i < bowls; i++) {
    choose = [...choose, 0n].map((x, k) => (k ? x + choose[k - 1] : x) % P);
  }
  let sum = 0n;
  for (let b = 49n; b >= 0n; b--) {
    if ((limit >> b & 1n) === 0n) continue;
    const free = 1n << b, low = (limit & (free - 1n)) + 1n;
    const at = [1n];
    for (let j = 0; j < bowls; j++) at.push(at[j] * low % P);
    let loose = free % P;
    for (let k = 1; k <= bowls; k++) {
      if ((bowls - k) % 2 === 0) {
        sum = (sum + choose[k] * loose % P * at[bowls - k]) % P;
      }
      loose = loose * free % P;
    }
    if (bowls % 2 === 1) return Number(sum);
  }
  return Number((sum + 1n) % P);
}
` },
    { name: 'Rounds the limit up to a full set of digits', js: `
function lostStarts(bowls, most) {
  const P = 1000000007n;
  let all = 1n;
  while (all <= BigInt(most)) all *= 2n;
  let ways = 1n;
  for (let i = 1; i < bowls; i++) ways = ways * all % P;
  return Number(ways);
}
` },
    { name: 'Forgets that the ones have to cancel', js: `
function lostStarts(bowls, most) {
  const P = 1000000007n, limit = BigInt(most);
  let choose = [1n];
  for (let i = 0; i < bowls; i++) {
    choose = [...choose, 0n].map((x, k) => (k ? x + choose[k - 1] : x) % P);
  }
  let sum = 0n;
  for (let b = 49n; b >= 0n; b--) {
    if ((limit >> b & 1n) === 0n) continue;
    const free = 1n << b, low = (limit & (free - 1n)) + 1n;
    const at = [1n];
    for (let j = 0; j < bowls; j++) at.push(at[j] * low % P);
    let loose = 1n;
    for (let k = 1; k <= bowls; k++) {
      sum = (sum + choose[k] * loose % P * at[bowls - k]) % P;
      loose = loose * free % P;
    }
    if (bowls % 2 === 1) return Number(sum);
  }
  return Number((sum + 1n) % P);
}
` },
    { name: 'Multiplies with rounded numbers', js: `
function lostStarts(bowls, most) {
  const P = 1000000007;
  let choose = [1];
  for (let i = 0; i < bowls; i++) choose = [...choose, 0].map((x, k) => (k ? x + choose[k - 1] : x) % P);
  let sum = 0;
  for (let b = 49; b >= 0; b--) {
    const free = 2 ** b, low = most % free + 1;
    if (Math.floor(most / free) % 2 === 0) continue;
    const at = [1];
    for (let j = 0; j < bowls; j++) at.push(at[j] * low % P);
    let loose = 1;
    for (let k = 1; k <= bowls; k++) {
      if ((bowls - k) % 2 === 0) sum = (sum + choose[k] * loose % P * at[bowls - k]) % P;
      loose = loose * free % P;
    }
    if (bowls % 2 === 1) return sum;
  }
  return (sum + 1) % P;
}
` },
  ],
  mistakes: [
    { title: 'One bowl too many is free', text: 'If k bowls are below the limit, only k − 1 of them choose freely. The last one has to repair what the others have done to the columns. Counting 2^b for it as well also counts fillings with odd columns.', wrong: 'Lets every bowl below the limit choose freely', shows: { bowls: 2, most: 6 } },
    { title: 'Forgetting the bowls that are all full', text: 'Every other filling falls below the limit somewhere. The one in which all bowls hold the most never does, so the loop does not see it. With an even number of bowls its XOR is 0.', wrong: 'Forgets that all bowls may be at the limit', shows: { bowls: 4, most: 3 } },
    { title: 'Going on with an odd number', text: 'To reach the next digit, all bowls must have had a one at this place. If their number is odd, this column is odd for good, and no smaller digit mends it.', wrong: 'Goes on with an odd number at the limit', shows: { bowls: 3, most: 6 } },
    { title: 'Products that are rounded', text: 'The remainders have up to 10 digits, so a product of two has up to 18. Numbers with a point keep only about 16 of them. Use 64 bits, or `BigInt` in JavaScript, and take the remainder after each product.' },
  ],
  questions: [
    { q: 'Why is a free bowl able to mend all columns at once?', a: 'Because nothing limits it any more. All its digits behind the place b may be 0 or 1. The other bowls say which ones are missing, and exactly one set of digits fits.' },
    { q: 'Does it matter which of the k bowls does the mending?', a: 'No. Say it is always the last one of them. The others choose freely before it, and every filling comes up exactly once in this way.' },
    { q: 'What if whoever takes the last pea loses?', a: 'Then the same fillings are lost as long as some bowl has two peas or more. If no bowl has more than one pea, it is the other way round: an odd number of peas is lost. So correct the count for these 2^n fillings.' },
    { q: 'Could the table over XOR values be made quicker?', a: 'Yes, with a transform that turns the joining of two bowls into plain products. Then a limit of some millions is possible, with about m · log m steps. For a limit with 16 digits that is still far too much.' },
    { q: 'And if every bowl had its own limit?', a: 'The same walk works, but the bowls at the limit are no longer alike. At each place a small table says in how many ways the ones come out even, with one entry for whether some bowl is free already.' },
  ],
  related: ['piles-of-stones', 'which-first-move-wins', 'any-pile-game-where-the-last-move-loses'],
}
