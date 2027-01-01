const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const runs = (n) => `${n} ${n === 1 ? 'run' : 'runs'}`
const singles = (n) => `${n} single ${n === 1 ? 'sock' : 'socks'}`
const listed = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const oneOf = (a, b) => (a === b ? `drawer ${a}` : `drawer ${a}${b > a + 1 ? ' to' : ' or'} ${b}`)

export default {
  rank: 700,
  title: 'Count stretches with exactly k odd numbers',
  also: ['number of nice subarrays', 'subarrays with k odd numbers', 'count subarrays with exactly k odds'],
  level: 'medium',
  tags: ['sliding window', 'counting', 'combinations'],
  topics: ['arrays'],
  about: 'Count the runs of neighbours in a list of whole numbers in which exactly k of the numbers are odd.',

  task: [
    'A chest has small drawers side by side, and `socks` says how many socks lie in each. Within a drawer the socks are put together in pairs. If the number is odd, a single sock is left over.',
    'You pull out a run of neighbouring drawers, one or more, without leaving any out. Return how many different runs contain exactly `k` single socks, so exactly `k` drawers with an odd number. An empty drawer has none, because 0 is even.',
  ],
  call: {
    name: 'countRuns',
    takes: {
      socks: { type: 'int[]', label: 'Socks per drawer', min: 0, max: 1000, least: 1, upTo: 100000, most: 9 },
      k: { type: 'int', label: 'Single socks k', min: 1, max: 100000 },
    },
    gives: 'long',
  },
  examples: [
    { in: { socks: [2, 4, 3, 6, 5, 2, 7, 4], k: 2 }, out: 10, why: 'Six runs contain the 3 and the 5 but not the 7. Four runs contain the 5 and the 7 but not the 3.' },
    { in: { socks: [0, 9, 0], k: 1 }, out: 4, why: 'The 9 alone, with the empty drawer on the left, with the one on the right, and with both.' },
    { in: { socks: [8, 5, 6, 4], k: 2 }, out: 0, why: 'Only one drawer has an odd number, so no run comes to two single socks.' },
  ],
  limits: [
    { is: '1 to 100,000 drawers', so: 'There can be 5 billion runs. With one odd number in the middle, 2.5 billion of them count, so the answer needs 64 bits.' },
    { is: '0 to 1,000 socks in a drawer', so: 'How large a number is plays no part. All that counts is whether it is odd.' },
    { is: 'k from 1 to 100,000', so: 'k may be larger than the number of odd drawers. Then the answer is 0.' },
  ],
  hints: [
    'Which drawers can you add to a run or take away from it without changing the number of single socks?',
    'Pick k odd numbers that follow each other. The run has to contain these and no other odd one. How far may it reach to the left, and how far to the right?',
    'What you choose on the left has nothing to do with what you choose on the right. So how many runs come out of 3 ways on one side and 2 on the other?',
  ],
  asks: {
    views: { socks: { type: 'row', label: 'socks in each drawer' } },
    *steps({ socks }) {
      const odd = range(0, socks.length).filter((i) => socks[i] % 2)
      const draw = (say, tone = {}, span) => ({ say, socks: { cells: socks, tone, span: span ? { run: span } : {} } })
      yield draw('Eight drawers with their socks. In three of them the number is odd: 3, 5 and 7. There one sock is left over.', { now: odd })
      yield draw('Wanted are runs with exactly 2 single socks. The run 3, 6, 5 is one of them.', { good: [2, 4], pair: [3] }, [2, 4])
      yield draw('With the 4 in front it is another run. The 4 is even, so there are still 2 single socks.', { good: [2, 4], pair: [1, 3] }, [1, 4])
      yield draw('From the 3 to the 7 there are 3 single socks. That is too many, so this run does not count.', { bad: [2, 4, 6], pair: [3, 5] }, [2, 6])
      yield draw('4, 3 and 6 have only one. Too few, so this does not count either.', { bad: [2], pair: [1, 3] }, [1, 3])
      yield draw('Asked for is how many runs have exactly 2 single socks. Here there are 10.')
    },
  },
  cases: [
    { name: 'One drawer, odd', in: { socks: [1], k: 1 } },
    { name: 'One drawer, empty', in: { socks: [0], k: 1 } },
    { name: 'All even', in: { socks: [2, 4, 6, 8], k: 1 } },
    { name: 'All odd', in: { socks: [1, 3, 5, 7, 9], k: 2 } },
    { name: 'More asked for than there are', in: { socks: [1, 3, 5], k: 100000 } },
    { name: 'As many as there are', in: { socks: [6, 1, 2, 3, 8, 4], k: 2 } },
    { name: 'Even drawers only between', in: { socks: [5, 2, 2, 2, 5], k: 1 } },
    { name: 'One odd number in the middle', in: { socks: [2, 2, 2, 7, 2, 2, 2], k: 1 } },
    { name: 'Smallest and largest number', in: { socks: [0, 1000, 999, 1000], k: 1 } },
  ],
  large: [1000, 20000, 100000],
  random: (r, n = r.int(1, 9)) => ({ socks: n > 10 ? r.ints(n, 0, 1000) : r.list(n, () => (r.chance(0.55) ? 2 * r.int(0, 4) : 2 * r.int(0, 4) + 1)), k: n > 10 ? 25 : r.int(1, 3) }),
  worst: (n) => ({ socks: Array.from({ length: n }, (_, i) => (i === n >> 1 ? 7 : 2)), k: 1 }),

  approaches: [
    {
      id: 'every-run',
      name: 'Look at every run',
      time: 'O(n²)', space: 'O(1)',
      cost: 'There are up to n · (n + 1) / 2 runs. Each one is the run before it with one drawer more, so it takes a single step.',
      idea: [
        'Start at each drawer in turn and pull out one more drawer at a time to the right. Count the odd numbers on the way. Each time there are exactly k of them, that is a hit.',
        'With more than k you can stop. Further to the right the number of odd ones never goes down again.',
      ],
      right: 'Every run has one first and one last drawer, and each such pair is tried once. Only runs with too many single socks are left out, and none of them could count.',
      use: 'For a few thousand drawers, or to check a faster solution.',
      views: { socks: { type: 'row', label: 'socks in each drawer' } },
      *steps({ socks, k }) {
        const n = socks.length
        let total = 0
        yield { at: 'begin', say: `No run is counted yet. We look for ${singles(k)} in a run.`, vars: { k, total }, socks: { cells: socks } }
        for (let first = 0; first < n; first++) {
          let odd = 0, last = first
          const hits = []
          for (; last < n; last++) {
            if (socks[last] % 2) { odd++; if (odd > k) break }
            if (odd === k) hits.push(last)
          }
          total += hits.length
          const stop = last < n ? ` The ${socks[last]} in drawer ${last} would be one too many.` : ''
          yield { at: hits.length ? ['start', 'hit'] : ['start', 'look'], say: hits.length ? `From drawer ${first} on the run may end at ${oneOf(hits[0], hits.at(-1))}. That is ${hits.length} more, ${total} in all.${stop}` : `From drawer ${first} to the end there ${odd > 1 ? 'are' : 'is'} ${odd ? `only ${singles(odd)}` : 'no single sock'}. No run counts.`, vars: { first, total }, socks: { cells: socks, at: { first }, span: { run: [first, last - 1] }, tone: { gone: range(0, first), pair: range(first, last), good: hits, ...(last < n ? { bad: [last] } : {}) } } }
        }
        yield { at: 'end', say: `Every drawer has been the first one. ${runs(total)} ${total === 1 ? 'has' : 'have'} exactly ${singles(k)}.`, vars: { total }, socks: { cells: socks } }
        return total
      },
      code: {
        python: `
def count_runs(socks, k):
    total = 0                                    #@ begin
    for first in range(len(socks)):              #@ start
        odd = 0
        for last in range(first, len(socks)):    #@ look
            odd += socks[last] % 2
            if odd > k:
                break
            if odd == k:
                total += 1                       #@ hit
    return total                                 #@ end
`,
        js: `
function countRuns(socks, k) {
  let total = 0;                                           //@ begin
  for (let first = 0; first < socks.length; first++) {     //@ start
    let odd = 0;
    for (let last = first; last < socks.length; last++) {  //@ look
      odd += socks[last] % 2;
      if (odd > k) break;
      if (odd === k) total++;                              //@ hit
    }
  }
  return total;                                            //@ end
}
`,
        java: `
class Solution {
  static long countRuns(int[] socks, int k) {
    long total = 0;                                        //@ begin
    for (int first = 0; first < socks.length; first++) {   //@ start
      int odd = 0;
      for (int last = first; last < socks.length; last++) {   //@ look
        odd += socks[last] % 2;
        if (odd > k) break;
        if (odd == k) total++;                             //@ hit
      }
    }
    return total;                                          //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long countRuns(const vector<int>& socks, int k) {
  int n = socks.size();
  long long total = 0;                                     //@ begin
  for (int first = 0; first < n; first++) {                //@ start
    int odd = 0;
    for (int last = first; last < n; last++) {             //@ look
      odd += socks[last] % 2;
      if (odd > k) break;
      if (odd == k) total++;                               //@ hit
    }
  }
  return total;                                            //@ end
}
`,
      },
    },
    {
      id: 'free-drawers-in-front',
      name: 'For each last drawer, count the starts',
      time: 'O(n)', space: 'O(1)',
      cost: 'Every drawer is the last one once, and `left` passes every drawer at most once. That makes at most 2n steps.',
      idea: [
        'Fix the last drawer. The run has to reach back over k odd numbers. So it begins at the k-th odd number from the right, or at one of the even drawers directly in front of it.',
        'Keep these possible starts as one number, `starts`. It only changes when a new odd number comes in: then another odd one is the k-th from the right, and `left` moves on past it and counts the drawers it passes.',
        'At an even last drawer nothing changes. The same number of starts is added once more.',
      ],
      right: '`left` passes a drawer only while the window has k single socks, and it stops behind the first of them. The drawers it has just passed are exactly the even ones in front of that odd number and the odd number itself. From each of them up to the last drawer there are k single socks, from any other start there are more or fewer.',
      use: 'When the drawers come one after the other and you want to know the number after each of them.',
      views: { socks: { type: 'row', label: 'socks in each drawer' }, ends: { type: 'row', label: 'runs that end at this drawer', index: false } },
      *steps({ socks, k }) {
        const n = socks.length, ends = []
        let left = 0, odd = 0, starts = 0, total = 0
        yield { at: 'begin', say: `As long as there are fewer than ${singles(k)}, a run cannot begin anywhere: \`starts\` is 0.`, vars: { starts, total }, socks: { cells: socks }, ends: { cells: ends } }
        for (let last = 0; last < n; last++) {
          const x = socks[last], fresh = x % 2 === 1, from = left
          if (fresh) { odd++; starts = 0 }
          while (odd === k) { if (socks[left] % 2) odd--; left++; starts++ }
          total += starts
          ends.push(starts)
          const good = range(left - starts, left), moved = left > from
          const say = !fresh
            ? starts ? `The ${x} is even, nothing changes. The run may still begin at ${oneOf(good[0], good.at(-1))}: ${starts} more, ${total} in all.` : `The ${x} is even. There are too few single socks for a run that ends here.`
            : moved ? `The ${x} is odd. Now the ${socks[left - 1]} in drawer ${left - 1} has to be the first odd one. The run may begin at ${oneOf(good[0], good.at(-1))}: ${starts} more, ${total} in all.`
              : `The ${x} is odd. That makes ${singles(odd)}, still too few.`
          yield { at: !fresh ? 'add' : moved ? ['fresh', 'move', 'add'] : 'fresh', say, vars: { last, starts, total }, socks: { cells: socks, at: { last }, span: starts ? { starts: [good[0], good.at(-1), 'good'] } : {}, tone: { gone: range(0, left - starts), pair: range(left, last), good, now: good.includes(last) ? [] : [last] } }, ends: { cells: ends, tone: { [starts ? 'good' : 'now']: [last] } } }
        }
        yield { at: 'end', say: `Added up over all last drawers: ${runs(total)}. ${ends.some((x, i) => x && x === ends[i + 1]) ? 'The same number came several times in a row.' : ''}`.trim(), vars: { total }, socks: { cells: socks }, ends: { cells: ends, tone: { good: range(0, n).filter((i) => ends[i]) } } }
        return total
      },
      code: {
        python: `
def count_runs(socks, k):
    left = odd = starts = total = 0              #@ begin
    for number in socks:
        if number % 2 == 1:
            odd += 1                             #@ fresh
            starts = 0                           #@ fresh
        while odd == k:
            odd -= socks[left] % 2
            left += 1                            #@ move
            starts += 1                          #@ move
        total += starts                          #@ add
    return total                                 #@ end
`,
        js: `
function countRuns(socks, k) {
  let left = 0, odd = 0, starts = 0, total = 0;            //@ begin
  for (const number of socks) {
    if (number % 2 === 1) {
      odd++;                                               //@ fresh
      starts = 0;                                          //@ fresh
    }
    while (odd === k) {
      odd -= socks[left] % 2;
      left++;                                              //@ move
      starts++;                                            //@ move
    }
    total += starts;                                       //@ add
  }
  return total;                                            //@ end
}
`,
        java: `
class Solution {
  static long countRuns(int[] socks, int k) {
    int left = 0, odd = 0, starts = 0;                     //@ begin
    long total = 0;                                        //@ begin
    for (int number : socks) {
      if (number % 2 == 1) {
        odd++;                                             //@ fresh
        starts = 0;                                        //@ fresh
      }
      while (odd == k) {
        odd -= socks[left] % 2;
        left++;                                            //@ move
        starts++;                                          //@ move
      }
      total += starts;                                     //@ add
    }
    return total;                                          //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long countRuns(const vector<int>& socks, int k) {
  int left = 0, odd = 0, starts = 0;                       //@ begin
  long long total = 0;                                     //@ begin
  for (int number : socks) {
    if (number % 2 == 1) {
      odd++;                                               //@ fresh
      starts = 0;                                          //@ fresh
    }
    while (odd == k) {
      odd -= socks[left] % 2;
      left++;                                              //@ move
      starts++;                                            //@ move
    }
    total += starts;                                       //@ add
  }
  return total;                                            //@ end
}
`,
      },
    },
    {
      id: 'multiply-the-gaps',
      name: 'Multiply the choices left and right',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk to write down the places of the odd numbers, then one multiplication for each group of k odd numbers that follow each other.',
      idea: [
        'Forget the even numbers for a moment. A run with exactly k single socks contains k odd numbers that follow each other. Take one such group. The run must begin after the odd number in front of the group and end before the odd number behind it.',
        'So on the left there are as many choices as there are steps from the odd number in front to the first of the group. On the right it is the same with the last of the group and the next one behind it.',
        'Each choice on the left goes together with each choice on the right. 3 choices and 2 choices make 3 · 2 = 6 runs. A place −1 in front of the chest and a place n behind it stand in for the odd numbers that are missing there.',
      ],
      right: 'Every run with k single socks belongs to exactly one group, the k odd numbers it contains. Within a group, a run is fixed by its first and its last drawer. The first one can be moved without touching the last one, so all pairs occur, and their number is the product.',
      use: 'When the odd numbers are rare, or when you have their places already. The same thought helps wherever a few marks decide and everything between them is free.',
      views: { socks: { type: 'row', label: 'socks in each drawer' }, odd: { type: 'row', label: 'places of odd numbers and borders', index: false }, pairs: { type: 'grid', label: 'the runs, by start and end' } },
      *steps({ socks, k }) {
        const n = socks.length, odd = [-1]
        let total = 0
        for (let i = 0; i < n; i++) if (socks[i] % 2) odd.push(i)
        odd.push(n)
        const many = odd.length - 2, inner = range(1, odd.length - 1)
        yield { at: 'note', say: `Write down where the odd numbers are${many ? `: at ${many === 1 ? 'place' : 'the places'} ${listed(odd.slice(1, -1))}` : '. There are none'}. The borders −1 and ${n} lie just outside the chest.`, vars: { k, total }, socks: { cells: socks, tone: { now: odd.slice(1, -1) } }, odd: { cells: odd, tone: { now: inner, kept: [0, odd.length - 1] } }, pairs: { rows: [] } }
        for (let g = 1; g + k < odd.length; g++) {
          const first = odd[g], last = odd[g + k - 1], before = odd[g - 1], after = odd[g + k]
          const group = odd.slice(g, g + k), walls = [before, after].filter((x) => x >= 0 && x < n)
          const base = { bad: walls, gone: range(0, before).concat(range(after + 1, n)) }
          const marks = { good: range(g, g + k), bad: [g - 1, g + k] }
          yield { at: 'group', say: `${k === 1 ? `Take the ${socks[first]}` : `Take ${group.length > 4 ? `these ${k} odd numbers` : listed(group.map((i) => `the ${socks[i]}`))} together`}. ${walls.length === 2 ? `The ${socks[before]} on the left and the ${socks[after]} on the right must stay outside.` : walls.length ? `The ${socks[walls[0]]} on the ${walls[0] === before ? 'left' : 'right'} must stay outside.` : 'There is no other odd number, so only the ends of the chest set a limit.'}`, vars: { total }, socks: { cells: socks, tone: { ...base, good: group, pair: range(before + 1, after).filter((i) => !group.includes(i)) } }, odd: { cells: odd, tone: marks }, pairs: { rows: [] } }
          const left = first - before, right = after - last
          const inside = { ...base, good: group, pair: range(first + 1, last).filter((i) => !group.includes(i)) }, span = { starts: [before + 1, first, 'pair'], ends: [last, after - 1, 'now'] }
          yield { at: 'sides', say: `It may begin at ${oneOf(before + 1, first).replace('drawer', 'place')}: ${first} − ${before < 0 ? '(−1)' : before} = ${left} ${left === 1 ? 'start' : 'starts'}. It may end at ${oneOf(last, after - 1).replace('drawer', 'place')}: ${after} − ${last} = ${right} ${right === 1 ? 'end' : 'ends'}.`, vars: { left, right, total }, socks: { cells: socks, tone: inside, span }, odd: { cells: odd, tone: marks }, pairs: { rows: [] } }
          const rows = range(0, left).map((r) => range(0, right).map((c) => total + r * right + c + 1))
          total += left * right
          yield { at: 'times', say: `${left === 1 ? 'The one start goes' : `Each of the ${left} starts goes`} with ${right === 1 ? 'the one end' : `each of the ${right} ends`}: ${left} · ${right} = ${left * right} ${left * right === 1 ? 'run' : 'runs'}. In all that is ${total} so far.`, vars: { left, right, total }, socks: { cells: socks, tone: inside, span }, odd: { cells: odd, tone: marks }, pairs: { rows, left: range(before + 1, first + 1).map((i) => `from ${i}`), top: range(last, after).map((i) => `to ${i}`), tone: { good: rows.flatMap((r, y) => r.map((_, x) => [y, x])) } } }
        }
        yield { at: 'end', say: many < k ? `There ${many === 1 ? 'is only 1 odd number' : many ? `are only ${many} odd numbers` : 'is no odd number'}, so no group of ${k} exists. The answer is ${total}.` : `Every group of ${k === 1 ? 'one odd number' : `${k} odd numbers`} has been counted. ${runs(total)} in all.`, vars: { total }, socks: { cells: socks, tone: { now: odd.slice(1, -1) } }, odd: { cells: odd }, pairs: { rows: [] } }
        return total
      },
      code: {
        python: `
def count_runs(socks, k):
    odd = [i for i, x in enumerate(socks) if x % 2 == 1]   #@ note
    odd = [-1] + odd + [len(socks)]              #@ note
    total = 0
    for g in range(1, len(odd) - k):             #@ group
        left = odd[g] - odd[g - 1]               #@ sides
        right = odd[g + k] - odd[g + k - 1]      #@ sides
        total += left * right                    #@ times
    return total                                 #@ end
`,
        js: `
function countRuns(socks, k) {
  const odd = [-1];                                        //@ note
  socks.forEach((x, i) => { if (x % 2 === 1) odd.push(i); });   //@ note
  odd.push(socks.length);                                  //@ note
  let total = 0;
  for (let g = 1; g + k < odd.length; g++) {               //@ group
    const left = odd[g] - odd[g - 1];                      //@ sides
    const right = odd[g + k] - odd[g + k - 1];             //@ sides
    total += left * right;                                 //@ times
  }
  return total;                                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long countRuns(int[] socks, int k) {
    List<Integer> odd = new ArrayList<>();
    odd.add(-1);                                           //@ note
    for (int i = 0; i < socks.length; i++) {
      if (socks[i] % 2 == 1) odd.add(i);                   //@ note
    }
    odd.add(socks.length);                                 //@ note
    long total = 0;
    for (int g = 1; g + k < odd.size(); g++) {             //@ group
      long left = odd.get(g) - odd.get(g - 1);             //@ sides
      long right = odd.get(g + k) - odd.get(g + k - 1);    //@ sides
      total += left * right;                               //@ times
    }
    return total;                                          //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long countRuns(const vector<int>& socks, int k) {
  int n = socks.size();
  vector<int> odd = {-1};                                  //@ note
  for (int i = 0; i < n; i++) {
    if (socks[i] % 2 == 1) odd.push_back(i);               //@ note
  }
  odd.push_back(n);                                        //@ note
  long long total = 0;
  for (int g = 1; g + k < (int)odd.size(); g++) {          //@ group
    long long left = odd[g] - odd[g - 1];                  //@ sides
    long long right = odd[g + k] - odd[g + k - 1];         //@ sides
    total += left * right;                                 //@ times
  }
  return total;                                            //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts one run for each group of k odd numbers',
      js: `
function countRuns(socks, k) {
  const many = socks.filter((x) => x % 2 === 1).length;
  return Math.max(0, many - k + 1);
}
`,
    },
    {
      name: 'Adds the choices left and right instead of multiplying them',
      js: `
function countRuns(socks, k) {
  const odd = [-1];
  socks.forEach((x, i) => { if (x % 2 === 1) odd.push(i); });
  odd.push(socks.length);
  let total = 0;
  for (let g = 1; g + k < odd.length; g++) {
    total += (odd[g] - odd[g - 1]) + (odd[g + k] - odd[g + k - 1]) - 1;
  }
  return total;
}
`,
    },
    {
      name: 'Forgets that adding no even drawer is a choice too',
      js: `
function countRuns(socks, k) {
  const odd = [-1];
  socks.forEach((x, i) => { if (x % 2 === 1) odd.push(i); });
  odd.push(socks.length);
  let total = 0;
  for (let g = 1; g + k < odd.length; g++) {
    total += (odd[g] - odd[g - 1] - 1) * (odd[g + k] - odd[g + k - 1] - 1);
  }
  return total;
}
`,
    },
    {
      name: 'Counts the runs with at most k single socks',
      js: `
function countRuns(socks, k) {
  let left = 0, odd = 0, total = 0;
  for (let last = 0; last < socks.length; last++) {
    odd += socks[last] % 2;
    while (odd > k) odd -= socks[left++] % 2;
    total += last - left + 1;
  }
  return total;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting only the shortest runs', text: 'For each group of k odd numbers there is one shortest run, from the first of them to the last. Every even drawer beside it makes further runs, and they all count.', wrong: 'Counts one run for each group of k odd numbers', shows: { socks: [2, 5], k: 1 } },
    { title: 'Adding the two sides', text: 'You choose a start and an end, both at once. With 3 starts and 2 ends these are 3 · 2 = 6 pairs. Adding counts how often you can move one end while the other one stays.', wrong: 'Adds the choices left and right instead of multiplying them', shows: { socks: [2, 2, 5, 2], k: 1 } },
    { title: 'Counting the even drawers only', text: 'Two even drawers in front of the group are three choices: take none, one or both. With a gap of 0 the side has one choice, not none, otherwise the product becomes 0.', wrong: 'Forgets that adding no even drawer is a choice too', shows: { socks: [5, 2], k: 1 } },
    { title: 'Counting at most k', text: 'A window that only shrinks when it has too many also counts the runs with fewer. You would have to subtract the runs with at most k − 1.', wrong: 'Counts the runs with at most k single socks', shows: { socks: [4, 5], k: 1 } },
    { title: 'Multiplying in 32 bits', text: 'With 50,000 even drawers on each side the product is 2.5 billion. In Java and C++ it is not enough that the total is a 64-bit number. The two factors must be too, or the product overflows before it is added.' },
  ],
  questions: [
    { q: 'What about k = 0?', a: 'Then there is no group that a run could belong to. The runs without a single sock lie completely inside one stretch of even drawers. A stretch of m drawers has m · (m + 1) / 2 of them, and you add that up over all stretches.' },
    { q: 'Can I solve it with running totals and a map?', a: 'Yes. Write 1 for each odd and 0 for each even number, and count the stretches with the sum k. Here the running total never goes down and rises by one at most, so a plain list is enough instead of a map.' },
    { q: 'Why does it not matter which numbers they are?', a: 'Because the question only asks for odd or even. You could replace each number by 1 or 0 at the beginning, and nothing would change. The same solution counts runs with k vowels, k holidays or k red cards.' },
    { q: 'How do I test in code whether a number is odd?', a: 'With `x % 2 == 1` if there are no negative numbers. In Java, JavaScript and C++ the remainder of −3 is −1, so with negative numbers `x % 2 != 0` is the safe way.' },
    { q: 'How do I find the longest run with exactly k odd numbers?', a: 'For each group take all even drawers on both sides. The run then goes from `odd[g − 1] + 1` to `odd[g + k] − 1`. The longest of these runs is the answer.' },
  ],
  related: ['count-stretches-with-given-sum', 'count-stretches-with-exactly-k-kinds', 'count-stretches-with-small-product'],
}
