const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const nth = (k) => `${k}${k % 10 === 1 && k % 100 !== 11 ? 'st' : k % 10 === 2 && k % 100 !== 12 ? 'nd' : k % 10 === 3 && k % 100 !== 13 ? 'rd' : 'th'}`
const stickers = (n) => (n === 1 ? '1 sticker' : `${n} stickers`)
// A page of the album: one field for each number, eight in a line
const WIDE = 8
const field = (x) => [Math.floor((x - 1) / WIDE), (x - 1) % WIDE]
const page = (last) => range(0, Math.ceil(last / WIDE)).map((r) => range(1, WIDE + 1).map((c) => r * WIDE + c))
const lastOf = (owned, k) => Math.max(WIDE, k + owned.filter((x) => x <= k + owned.length).length)

export default {
  rank: 718,
  title: 'The k-th missing number',
  also: ['kth missing positive number', 'k-th positive integer not in a list', 'find the k-th gap'],
  level: 'easy',
  tags: ['binary search', 'counting'],
  topics: ['searching'],
  about: 'You know which numbers of a series you have. Which is the k-th one you do not have? Each number tells how many are missing before it.',

  task: [
    'You collect stickers. They are numbered 1, 2, 3 and so on, and the series goes on without an end. The list `owned` holds the numbers you have, each of them once and in rising order.',
    'Write down all numbers that you do not have, from the smallest on. Return the `k`-th of them. The first one is k = 1.',
  ],
  call: {
    name: 'kthMissing',
    takes: {
      owned: { type: 'int[]', label: 'Stickers you have', min: 1, max: 1000000000, least: 0, upTo: 100000, most: 8 },
      k: { type: 'int', label: 'Which missing one, k', min: 1, max: 1000000000, most: 24 },
    },
    gives: 'int',
    valid: ({ owned }) => owned.some((x, i) => i && owned[i - 1] >= x) ? 'Stickers you have: the numbers have to rise, and none may be there twice.' : undefined,
  },
  examples: [
    { in: { owned: [1, 2, 5, 6, 7, 11, 13], k: 4 }, out: 9, why: 'The missing numbers are 3, 4, 8, 9, 10, 12, 14 and so on. The fourth one is 9.' },
    { in: { owned: [4, 5, 9], k: 2 }, out: 2, why: '1, 2 and 3 are missing right at the start. The second of them is 2.' },
    { in: { owned: [1, 2, 3], k: 5 }, out: 8, why: 'Nothing is missing up to 3. After that everything is: 4, 5, 6, 7, 8.' },
  ],
  limits: [
    { is: '0 to 100,000 stickers', so: 'Going through all of them once is fine. Halving needs only 17 looks.' },
    { is: 'Numbers from 1 to 1,000,000,000', so: 'The numbers can be far apart. Whoever counts up one by one passes every gap from end to end.' },
    { is: 'k from 1 to 1,000,000,000', so: 'The answer can lie far behind the last sticker you have. Counting up to it could take a billion steps.' },
  ],
  hints: [
    'Suppose you had no stickers at all. What would be the k-th missing number? What changes when you get sticker number 1?',
    'Take the sticker 11 in the list 1, 2, 5, 6, 7, 11. It is your sixth one. Which number would it have if nothing were missing before it?',
    'So a single look at a place tells how many numbers are missing before it. This count never falls from left to right, so you can halve.',
  ],
  asks: {
    views: { album: { type: 'grid', look: 'map', label: 'the album: one field for each number' } },
    *steps({ owned, k }) {
      const rows = page(16), have = owned.map(field)
      const draw = (say, tone = {}, vars = {}) => ({ say, vars: { k, ...vars }, album: { rows, tone } })
      yield draw('An album has a field for each number. Only its first 16 fields are drawn, it goes on without an end.')
      yield draw('You have seven stickers: 1, 2, 5, 6, 7, 11 and 13.', { kept: have })
      yield draw('All other numbers are missing. Counted from the smallest on, 3 is the first and 4 the second.', { kept: have, now: [3, 4].map(field) })
      yield draw('The field number 4 is not what we look for. k = 4 means the fourth empty field.', { kept: have, bad: [field(4)] })
      yield draw('The empty fields are 3, 4, 8, 9 and so on. The fourth one is 9: return 9.', { kept: have, now: [3, 4, 8].map(field), good: [field(9)] }, { answer: 9 })
    },
  },
  hidden: [
    { name: 'No stickers at all', in: { owned: [], k: 6 }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'One sticker, right on the answer', in: { owned: [3], k: 3 }, breaks: 'Code that counts the gaps between the stickers, but not the one in front.', catches: ['Counts the gaps between the stickers, but not the one in front'] },
    { name: 'One sticker, just behind the answer', in: { owned: [4], k: 3 }, breaks: 'Code that goes past a sticker with exactly k missing before it.', catches: ['Counts the gaps between the stickers, but not the one in front', 'Goes past a sticker with exactly k missing before it'] },
    { name: 'Nothing missing until the end', in: { owned: [1, 2, 3, 4, 5, 6], k: 1 }, breaks: 'Code that adds the stickers up to k once and stops there.', catches: ['Adds the stickers up to k once and stops there'] },
    { name: 'Just as many missing as asked for', in: { owned: [2, 4, 7, 8, 12], k: 4 }, breaks: 'Code that goes past a sticker with exactly k missing before it.', catches: ['Counts the gaps between the stickers, but not the one in front', 'Goes past a sticker with exactly k missing before it'] },
    { name: 'Every second number', in: { owned: [2, 4, 6, 8, 10, 12], k: 5 }, breaks: 'Code that adds the stickers up to k once and stops there.', catches: ['Adds the stickers up to k once and stops there', 'Counts the gaps between the stickers, but not the one in front', 'Goes past a sticker with exactly k missing before it'] },
    { name: 'A run that pushes on and on', in: { owned: [3, 4, 5, 6, 7, 8], k: 3 }, breaks: 'Code that counts the gaps between the stickers, but not the one in front.', catches: ['Adds the stickers up to k once and stops there', 'Counts the gaps between the stickers, but not the one in front'] },
    { name: 'All of them far away', in: { owned: [1000, 1001, 1002], k: 20 }, breaks: 'Code that takes the number right before the sticker with enough missing.', catches: ['Counts the gaps between the stickers, but not the one in front', 'Takes the number right before the sticker with enough missing'] },
    { name: 'A sticker with the largest number', in: { owned: [1, 1000000000], k: 7 }, breaks: 'Code that takes the number right before the sticker with enough missing.', catches: ['Takes the number right before the sticker with enough missing'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Code that takes the number right before the sticker with enough missing, or that adds the stickers up to k once and stops there.', catches: ['Adds the stickers up to k once and stops there', 'Counts the gaps between the stickers, but not the one in front', 'Takes the number right before the sticker with enough missing'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Count up, number by number” runs out of time here in some languages.', catches: ['count-up: js, python'], near: ['count-up: java, cpp'] },
  ],
  random(r, n) {
    const size = n ?? r.int(0, 8), owned = []
    let x = 0
    for (let i = 0; i < size; i++) { x += r.chance(0.5) ? 1 : r.int(1, n ? 200 : 4); owned.push(x) }
    return { owned, k: n ? r.int(1, x) : r.int(1, 12) }
  },
  // Many looks and many pushes: the answer lies behind all of them
  worst: (n) => ({ owned: range(1, n + 1), k: 1000000000 }),

  approaches: [
    {
      id: 'count-up',
      name: 'Count up, number by number',
      time: 'O(n + k)', space: 'O(1)', growth: false,
      cost: 'n is the number of stickers. Each step passes one number, either one you have or one that is missing, so there are at most n + k steps. With k = 1,000,000,000 that takes far too long.',
      idea: [
        'Go through the numbers 1, 2, 3 and so on. Keep a finger on the next sticker in the list.',
        'If the number is under your finger, you have it: move the finger on. If not, it is missing: count it. The number at which the count reaches k is the answer.',
      ],
      right: 'Every number from 1 on is looked at, in order, and the finger always stands at the smallest sticker not passed yet. So a number that is not under the finger is not in the list at all. That way each missing number is counted once and in the right order.',
      use: 'When k and the numbers are small, or when you want to list all missing numbers and not only one of them.',
      views: { album: { type: 'grid', look: 'map', label: 'the album, violet: you have it' } },
      *steps({ owned, k }) {
        const rows = page(lastOf(owned, k)), have = [], empty = []
        const draw = (at, say, vars, tone = {}) => ({ at, say, vars: { k, ...vars }, album: { rows, tone: { kept: have.map(field), pair: empty.map(field), ...tone } } })
        let missing = 0, next = 0
        yield draw('begin', `Look for the ${nth(k)} number that is not in the list. Start before field 1, with nothing counted.`, { missing })
        for (let number = 1; ; number++) {
          if (owned[next] === number) {
            next++
            have.push(number)
            yield draw('have', `${number} is in the list. You have it, so the count stays at ${missing}.`, { number, missing }, { now: [field(number)] })
          } else {
            missing++
            const done = missing === k
            yield draw(done ? ['miss', 'done'] : 'miss', done ? `${number} is missing as well, and that makes ${missing}. The answer is ${number}.` : `${number} is not in the list. That is the ${nth(missing)} missing number, we want the ${nth(k)}.`, { number, missing }, { [done ? 'good' : 'now']: [field(number)] })
            if (done) return number
            empty.push(number)
          }
        }
      },
      code: {
        python: `
def kth_missing(owned, k):
    missing, next_one, number = 0, 0, 0       #@ begin
    while True:
        number += 1
        if next_one < len(owned) and owned[next_one] == number:
            next_one += 1                     #@ have
        else:
            missing += 1                      #@ miss
            if missing == k:
                return number                 #@ done
`,
        js: `
function kthMissing(owned, k) {
  let missing = 0, next = 0;                  //@ begin
  for (let number = 1; ; number++) {
    if (owned[next] === number) {
      next++;                                 //@ have
    } else {
      missing++;                              //@ miss
      if (missing === k) return number;       //@ done
    }
  }
}
`,
        java: `
class Solution {
  static int kthMissing(int[] owned, int k) {
    int missing = 0, next = 0;                //@ begin
    for (int number = 1; ; number++) {
      if (next < owned.length && owned[next] == number) {
        next++;                               //@ have
      } else {
        missing++;                            //@ miss
        if (missing == k) return number;      //@ done
      }
    }
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int kthMissing(const vector<int>& owned, int k) {
  int missing = 0, next = 0;                  //@ begin
  for (int number = 1; ; number++) {
    if (next < (int)owned.size() && owned[next] == number) {
      next++;                                 //@ have
    } else {
      missing++;                              //@ miss
      if (missing == k) return number;        //@ done
    }
  }
}
`,
      },
    },
    {
      id: 'push-the-answer',
      name: 'Let each sticker push the answer on',
      time: 'O(n)', space: 'O(1)',
      cost: 'One comparison and at most one addition for each sticker. How large k is and how wide the gaps are plays no part.',
      idea: [
        'With an empty album everything is missing, so the k-th missing number is k itself. Begin with this answer.',
        'Now put in your stickers one after the other, from the smallest on. A sticker at or before the answer takes one missing number away in front, so the answer moves on by one. The first sticker behind the answer changes nothing any more, and neither do those after it.',
      ],
      right: 'After each sticker, `answer` is the k-th missing number for the stickers that are in the album so far. A new one at or before it leaves only k − 1 missing numbers up to there, so the k-th is the next number. This next one is free: all stickers put in so far are smaller than the new one, or equal to it.',
      use: 'When the list has to be read anyway, or arrives one number at a time. It is also the shortest solution to write down.',
      views: { album: { type: 'grid', look: 'map', label: 'the album, filled sticker by sticker' } },
      *steps({ owned, k }) {
        const rows = page(lastOf(owned, k)), last = rows.length * WIDE, have = []
        const draw = (at, say, answer, tone) => ({ at, say, vars: { k, answer }, album: { rows, tone: { kept: have.filter((x) => x <= last).map(field), ...tone } } })
        let answer = k
        yield draw('begin', `Think of an empty album. Then every number is missing, and the ${nth(k)} missing one is ${k} itself.`, answer, { now: [field(k)] })
        for (const number of owned) {
          if (number > answer) {
            yield draw('stop', `Sticker ${number} lies behind ${answer}. It takes nothing away in front of it, and all later ones do not either.`, answer, { now: [field(answer)], ...(number <= last && { bad: [field(number)] }) })
            break
          }
          have.push(number)
          answer++
          yield draw('push', `Put in ${number}. It is not behind ${answer - 1}, so one missing number less lies in front: the answer moves on to ${answer}.`, answer, { now: [field(answer)] })
        }
        yield draw('done', `${stickers(have.length)} pushed the answer from ${k} to ${answer}. The ${nth(k)} missing number is ${answer}.`, answer, { good: [field(answer)] })
        return answer
      },
      code: {
        python: `
def kth_missing(owned, k):
    answer = k                                #@ begin
    for number in owned:
        if number > answer:
            break                             #@ stop
        answer += 1                           #@ push
    return answer                             #@ done
`,
        js: `
function kthMissing(owned, k) {
  let answer = k;                             //@ begin
  for (const number of owned) {
    if (number > answer) break;               //@ stop
    answer++;                                 //@ push
  }
  return answer;                              //@ done
}
`,
        java: `
class Solution {
  static int kthMissing(int[] owned, int k) {
    int answer = k;                           //@ begin
    for (int number : owned) {
      if (number > answer) break;             //@ stop
      answer++;                               //@ push
    }
    return answer;                            //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int kthMissing(const vector<int>& owned, int k) {
  int answer = k;                             //@ begin
  for (int number : owned) {
    if (number > answer) break;               //@ stop
    answer++;                                 //@ push
  }
  return answer;                              //@ done
}
`,
      },
    },
    {
      id: 'halve-the-gaps',
      name: 'Read off the gaps and halve',
      time: 'O(log n)', space: 'O(1)',
      cost: 'Each look halves the stretch between `lo` and `hi`. For 100,000 stickers that is at most 17 looks, however large the numbers are.',
      idea: [
        'The number on a sticker tells how many are missing before it. Your sixth sticker would be number 6 if you had them all. If it is number 11, then 11 − 6 = 5 are missing. In code this is `owned[i] - (i + 1)`, because places are counted from 0.',
        'Find the first sticker with at least k missing before it. `lo` stands at one with too few, `hi` at one with enough. Look in the middle and move one of them, until they are neighbours.',
        'Then `hi` stickers lie before the answer. Each of them has pushed it on by one, so the answer is `k + hi`.',
      ],
      right: 'From one sticker to the next the number grows by at least 1, and the place by exactly 1. So the count of missing numbers never falls from left to right, and one look decides about a whole side. All stickers up to `lo` have fewer than k missing before them, so they lie before the answer. The one at `hi` has at least k before it, so it lies behind. That makes exactly `hi` stickers before the answer, and k missing numbers up to it: k + hi in all.',
      use: 'When the list lies in memory already, above all when the same list is asked for many different k. Then each question costs 17 looks instead of a whole walk.',
      views: { owned: { type: 'row', label: 'stickers you have' }, before: { type: 'row', index: false, label: 'missing numbers before each' } },
      *steps({ owned, k }) {
        const n = owned.length, known = Array(n).fill('')
        let lo = -1, hi = n
        const sides = (a, b) => ({ kept: range(0, a + 1), gone: range(b, n) })
        const draw = (at, say, vars, tone, names = { lo, hi }) => ({ at, say, vars: { k, lo, hi, ...vars }, owned: { cells: owned, at: names, tone }, before: { cells: known, tone } })
        yield draw('begin', n ? `Look for the first sticker with at least ${k} missing before it. lo stands in front of the list, hi behind it.` : 'There are no stickers, so lo and hi are neighbours at once.', {}, {})
        while (hi - lo > 1) {
          const middle = (lo + hi) >> 1, was = { lo, middle, hi }, missing = owned[middle] - (middle + 1), enough = missing >= k
          known[middle] = missing
          yield draw('look', `Sticker ${owned[middle]} is your ${nth(middle + 1)}. With no gaps it would be number ${middle + 1}, so ${owned[middle]} - ${middle + 1} = ${missing} ${missing === 1 ? 'is' : 'are'} missing before it.`, { middle, missing }, { ...sides(lo, hi), now: [middle] }, was)
          if (enough) hi = middle; else lo = middle
          yield draw(enough ? 'enough' : 'few', enough ? `${missing} is at least ${k}, so the answer lies before ${owned[middle]}. For all stickers to the right this holds too: hi moves to ${hi}.` : `${missing} is fewer than ${k}, so the answer lies behind ${owned[middle]}. All stickers to the left have no more: lo moves to ${lo}.`, { missing }, sides(lo, hi))
        }
        yield draw('done', `${hi === 1 ? '1 sticker lies' : `${hi} stickers lie`} before the answer${hi ? `, and each pushes it on by one: ${k} + ${hi} = ${k + hi}. The answer is ${k + hi}` : `, so nothing pushes it on. The answer is ${k}`}.`, { answer: k + hi }, sides(lo, hi))
        return k + hi
      },
      code: {
        python: `
def kth_missing(owned, k):
    lo, hi = -1, len(owned)                   #@ begin
    while hi - lo > 1:
        middle = (lo + hi) // 2
        missing = owned[middle] - (middle + 1)   #@ look
        if missing >= k:
            hi = middle                       #@ enough
        else:
            lo = middle                       #@ few
    return k + hi                             #@ done
`,
        js: `
function kthMissing(owned, k) {
  let lo = -1, hi = owned.length;             //@ begin
  while (hi - lo > 1) {
    const middle = (lo + hi) >> 1;
    const missing = owned[middle] - (middle + 1);   //@ look
    if (missing >= k) hi = middle;            //@ enough
    else lo = middle;                         //@ few
  }
  return k + hi;                              //@ done
}
`,
        java: `
class Solution {
  static int kthMissing(int[] owned, int k) {
    int lo = -1, hi = owned.length;           //@ begin
    while (hi - lo > 1) {
      int middle = (lo + hi) / 2;
      int missing = owned[middle] - (middle + 1);   //@ look
      if (missing >= k) hi = middle;          //@ enough
      else lo = middle;                       //@ few
    }
    return k + hi;                            //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int kthMissing(const vector<int>& owned, int k) {
  int lo = -1, hi = owned.size();             //@ begin
  while (hi - lo > 1) {
    int middle = (lo + hi) / 2;
    int missing = owned[middle] - (middle + 1);   //@ look
    if (missing >= k) hi = middle;            //@ enough
    else lo = middle;                         //@ few
  }
  return k + hi;                              //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Adds the stickers up to k once and stops there',
      js: `
function kthMissing(owned, k) {
  let before = 0;
  while (before < owned.length && owned[before] <= k) before++;
  return k + before;
}
`,
    },
    {
      name: 'Counts the gaps between the stickers, but not the one in front',
      js: `
function kthMissing(owned, k) {
  if (owned.length === 0) return k;
  let left = k;
  for (let i = 1; i < owned.length; i++) {
    const gap = owned[i] - owned[i - 1] - 1;
    if (gap >= left) return owned[i - 1] + left;
    left -= gap;
  }
  return owned[owned.length - 1] + left;
}
`,
    },
    {
      name: 'Goes past a sticker with exactly k missing before it',
      js: `
function kthMissing(owned, k) {
  let lo = -1, hi = owned.length;
  while (hi - lo > 1) {
    const middle = (lo + hi) >> 1;
    if (owned[middle] - (middle + 1) > k) hi = middle;
    else lo = middle;
  }
  return k + hi;
}
`,
    },
    {
      name: 'Takes the number right before the sticker with enough missing',
      js: `
function kthMissing(owned, k) {
  for (let i = 0; i < owned.length; i++) {
    if (owned[i] - (i + 1) >= k) return owned[i] - 1;
  }
  return owned.length + k;
}
`,
    },
  ],
  mistakes: [
    { title: 'Pushing only once', text: 'The stickers up to k push the answer on. But on its way it can reach further stickers, and those push it as well. So compare each sticker with the answer as it is now, not with k.', wrong: 'Adds the stickers up to k once and stops there', shows: { owned: [2, 4], k: 3 } },
    { title: 'Forgetting the gap in front', text: 'If the first sticker is number 4, then 1, 2 and 3 are missing already. The number itself says so: `owned[0] - 1` are missing before it.', wrong: 'Counts the gaps between the stickers, but not the one in front', shows: { owned: [4, 5, 9], k: 2 } },
    { title: 'Mixing up more than k and at least k', text: 'If exactly k numbers are missing before a sticker, the k-th of them lies before this sticker, not behind it. So the test is `missing >= k`.', wrong: 'Goes past a sticker with exactly k missing before it', shows: { owned: [3], k: 2 } },
    { title: 'Answering with the number before the sticker', text: 'Before the sticker at `hi` there may be more than k missing numbers. Then the number right before it is one of the later ones. The answer is `k + hi`, whatever the sticker says.', wrong: 'Takes the number right before the sticker with enough missing', shows: { owned: [1, 9], k: 2 } },
  ],
  questions: [
    { q: 'Why is the answer simple to say as k + hi?', a: 'Up to the answer there are two kinds of numbers: the k missing ones and the stickers you have. There are `hi` such stickers. Together they are all numbers from 1 up to the answer, so there are k + hi of them.' },
    { q: 'How do I find out how many are missing in total?', a: 'Up to the last sticker it is the number on it minus how many you have. Behind it everything is missing, because the series has no end.' },
    { q: 'What if the list is not sorted?', a: 'Sort it first, that takes n log n steps. Or mark the stickers up to k + n in a table and count the empty fields, since the answer never lies further out.' },
    { q: 'What if a number may be there twice?', a: 'Then the place no longer says how many different stickers lie before it, and the subtraction goes wrong. Take out the repeats first.' },
    { q: 'Can I ask which numbers up to n are missing?', a: 'Count up as in the first solution, but only to n, and write down each number that is not under your finger. If only a single one is missing and the list is not sorted, a sum does it, see the problem with the one missing number.' },
  ],
  related: ['first-yes-after-all-the-nos', 'missing-number-from-zero-to-n', 'smallest-missing-positive-number', 'the-k-th-number-still-in-the-row'],
}
