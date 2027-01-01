const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const signed = (x) => String(x).replace('-', '−')
// 3 − 5 + 4, with a minus and not with a plus and a minus
const chain = (list) => list.map((x, i) => (i ? (x < 0 ? ` − ${-x}` : ` + ${x}`) : signed(x))).join('')
const plus = (sum, x) => chain([sum, x])

export default {
  rank: 676,
  title: 'Largest stretch with one number left out',
  known: ["Kadane's algorithm with two states"],
  also: ['maximum subarray sum with one deletion', 'maximum sum subarray removing at most one element', 'kadane with one skip'],
  level: 'medium',
  sections: ['dp-sequences'],
  tags: ['dynamic programming', 'prefix sums'],
  topics: ['arrays'],
  about: 'Find the largest sum of a run of neighbouring numbers when you may leave out one number inside of it.',

  task: [
    'You want to watch a part of a series. `fun[i]` says how much you will enjoy episode `i`. Below 0 means that it will annoy you.',
    'You may begin at any episode, watch one after the other, and stop when you like. On the way you may skip one episode, but only one.',
    'Return the largest total of fun you can get. You have to watch at least one episode, also if all of them are bad.',
  ],
  call: {
    name: 'mostFun',
    takes: { fun: { type: 'int[]', label: 'Fun per episode', min: -10000, max: 10000, least: 1, upTo: 50000, most: 8 } },
    gives: 'int',
  },
  examples: [
    { in: { fun: [3, -5, 4, 2, -7, 5, -1] }, out: 11, why: 'Begin at episode 2, skip the −7 and stop after the 5: 4 + 2 + 5 = 11. Without a skip 4 + 2 = 6 would be the most.' },
    { in: { fun: [6, -2, 5, -4, 7] }, out: 16, why: '6 − 2 + 5 + 7 = 16. You can skip the −4 but not the −2 as well, so that one has to be watched.' },
    { in: { fun: [-4, -2, -6] }, out: -2, why: 'One episode has to be watched. The −2 is the least bad one.' },
    { in: { fun: [2, 5, 1] }, out: 8, why: 'You may skip, but you do not have to. Here every episode is fun.' },
  ],
  limits: [
    { is: '1 to 50,000 episodes', so: 'There are 1.25 billion pairs of a first and a last episode. Trying them all takes seconds.' },
    { is: 'Fun between -10,000 and 10,000', so: 'No total goes beyond 500 million, so 32 bits are enough.' },
  ],
  hints: [
    'Suppose you know the first and the last episode. Which one do you skip then? With this rule you can already try all stretches.',
    'Now suppose you know which episode you skip. What is left are two stretches: one that ends right before it, and one that begins right behind it.',
    'Walk once and carry two totals that end here: one with the skip still in your pocket, one with the skip used. The skip can be used right now: then the second total is what the first one was a step ago.',
  ],
  asks: {
    views: { fun: { type: 'row', label: 'fun per episode' } },
    *steps({ fun }) {
      const draw = (say, tone = {}, span) => ({ say, fun: { cells: fun, tone, span: span ? { watched: span } : {} } })
      yield draw('Seven episodes. Some are fun, some annoy you.')
      yield draw('Without a skip, episodes 2 and 3 are the best: 4 + 2 = 6.', { pair: [2, 3] }, [2, 3])
      yield draw('Now watch on from episode 2 to 5 and skip the −7. That makes 4 + 2 + 5 = 11, and there is nothing better.', { good: [2, 3, 5], gone: [4] }, [2, 5])
      yield draw('Beginning at the 3 would bring more fun, but then the −5 is in the way as well. Two skips are not allowed.', { bad: [1, 4], pair: [0, 2, 3, 5] }, [0, 5])
      yield draw('Asked for is only the total, 11.', { good: [2, 3, 5], gone: [4] }, [2, 5])
    },
  },
  hidden: [
    { name: 'A single bad episode', in: { fun: [-3] }, breaks: 'Code that skips the only episode and says 0.', catches: ['Skips the only episode and says 0'] },
    { name: 'Bad ones only, the best at the end', in: { fun: [-9, -8, -1] }, breaks: 'Code that skips the only episode and says 0.', catches: ['Skips the only episode and says 0'] },
    { name: 'A skip between two good ones', in: { fun: [5, -9, 5] }, breaks: 'Code that finds the best stretch first and then strikes its smallest number.', catches: ['Finds the best stretch first and then strikes its smallest number', 'Lets Ann go first, so Bob never skips anything'] },
    { name: 'The bad one is cheap enough to watch', in: { fun: [7, -1, 7, -8, 7] }, breaks: 'Code that skips as often as it likes.', catches: ['Finds the best stretch first and then strikes its smallest number', 'Lets Ann go first, so Bob never skips anything', 'Skips as often as it likes'] },
    { name: 'The first good one is not worth a skip', in: { fun: [1, -6, 9, 8] }, breaks: 'Code that lets Ann go first, so Bob never skips anything.', catches: ['Finds the best stretch first and then strikes its smallest number', 'Lets Ann go first, so Bob never skips anything'] },
    { name: 'Zeros', in: { fun: [0, -2, 0] }, breaks: 'The smaller of two values where the larger one is meant, or the other way round.' },
    { name: 'The second gap is worse', in: { fun: [4, -3, 5, -10, 6, 2] }, breaks: 'Code that finds the best stretch first and then strikes its smallest number, or that skips as often as it likes.', catches: ['Finds the best stretch first and then strikes its smallest number', 'Lets Ann go first, so Bob never skips anything', 'Skips as often as it likes'] },
    { name: 'Two bad ones side by side', in: { fun: [8, -2, -3, 8] }, breaks: 'Code that lets Ann go first, so Bob never skips anything.', catches: ['Lets Ann go first, so Bob never skips anything', 'Skips as often as it likes'] },
    { name: 'The largest numbers', in: { fun: [10000, -10000, 10000, 10000] }, breaks: 'Code that lets Ann go first, so Bob never skips anything.', catches: ['Lets Ann go first, so Bob never skips anything'] },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Ways that are right but too slow. “Try every stretch, skip its smallest” runs out of time here in Python.', catches: ['every-stretch: python', 'Lets Ann go first, so Bob never skips anything', 'Skips as often as it likes'], near: ['every-stretch: js, java, cpp'] },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Try every stretch, skip its smallest” runs out of time here in Python.', catches: ['every-stretch: python', 'Lets Ann go first, so Bob never skips anything', 'Skips as often as it likes'], near: ['every-stretch: js, java, cpp'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ fun: n > 8 ? r.ints(n, -10000, r.pick([3000, 9000, 10000])) : r.ints(n, -9, 7) }),
  worst: (n) => ({ fun: range(0, n).map((i) => (i % 3 === 2 ? -4 : 3)) }),

  approaches: [
    {
      id: 'every-stretch',
      name: 'Try every stretch, skip its smallest',
      time: 'O(n²)', space: 'O(1)',
      cost: 'All pairs of a first and a last episode are tried. The sum and the smallest number are carried along, so each pair costs only a few steps.',
      idea: 'Take each episode as the first one and let the last one move to the right. Keep the total and the smallest number of this stretch. If you use the skip, use it on the smallest number. So the stretch is worth its total, or its total without the smallest number, whichever is more.',
      right: 'With a fixed first and last episode, skipping the smallest number leaves the most. And all pairs of first and last are tried. A stretch of one episode may not be skipped away, because then nothing would be watched.',
      use: 'For up to a few thousand episodes, or to check the faster ways.',
      views: { fun: { type: 'row', label: 'fun per episode' } },
      *steps({ fun }) {
        const n = fun.length
        let best = fun[0]
        yield { at: 'begin', say: `Watching only episode 0 brings ${signed(best)}. That is the total to beat.`, vars: { best }, fun: { cells: fun, tone: { now: [0] } } }
        for (let first = 0; first < n; first++) {
          let total = 0, least = first
          for (let last = first; last < n; last++) {
            total += fun[last]
            if (fun[last] < fun[least]) least = last
            const skip = last > first && fun[least] < 0, worth = last > first ? Math.max(total, total - fun[least]) : total, better = worth > best
            if (better) best = worth
            const what = first === last ? `Only episode ${first}: ${signed(total)}.` : skip ? `Episodes ${first} to ${last} make ${signed(total)}. Without the ${signed(fun[least])} it is ${signed(worth)}.` : `Episodes ${first} to ${last} make ${signed(total)}, and there is nothing bad to skip.`
            yield {
              at: better ? ['try', 'best'] : 'try', say: `${what} ${better ? 'The best so far.' : `Not more than ${signed(best)}.`}`, vars: { best, total },
              fun: { cells: fun, at: { first, last }, span: { stretch: [first, last] }, tone: { [better ? 'good' : 'now']: range(first, last + 1), gone: skip ? [least] : [] } },
            }
          }
        }
        yield { at: 'end', say: `All stretches were tried. The most fun you can have is ${signed(best)}.`, vars: { best }, fun: { cells: fun } }
        return best
      },
      code: {
        python: `
def most_fun(fun):
    best = fun[0]                                     #@ begin
    for first in range(len(fun)):
        total = 0
        least = fun[first]
        for last in range(first, len(fun)):
            total += fun[last]                        #@ try
            least = min(least, fun[last])
            worth = total if last == first else max(total, total - least)   #@ try
            if worth > best:
                best = worth                          #@ best
    return best                                       #@ end
`,
        js: `
function mostFun(fun) {
  let best = fun[0];                                  //@ begin
  for (let first = 0; first < fun.length; first++) {
    let total = 0, least = fun[first];
    for (let last = first; last < fun.length; last++) {
      total += fun[last];                             //@ try
      if (fun[last] < least) least = fun[last];
      const worth = last > first && least < 0 ? total - least : total;   //@ try
      if (worth > best) {
        best = worth;                                 //@ best
      }
    }
  }
  return best;                                        //@ end
}
`,
        java: `
class Solution {
  static int mostFun(int[] fun) {
    int best = fun[0];                                //@ begin
    for (int first = 0; first < fun.length; first++) {
      int total = 0, least = fun[first];
      for (int last = first; last < fun.length; last++) {
        total += fun[last];                           //@ try
        least = Math.min(least, fun[last]);
        int worth = last > first && least < 0 ? total - least : total;   //@ try
        if (worth > best) {
          best = worth;                               //@ best
        }
      }
    }
    return best;                                      //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostFun(const vector<int>& fun) {
  int n = fun.size();
  int best = fun[0];                                  //@ begin
  for (int first = 0; first < n; first++) {
    int total = 0, least = fun[first];
    for (int last = first; last < n; last++) {
      total += fun[last];                             //@ try
      least = min(least, fun[last]);
      int worth = last > first && least < 0 ? total - least : total;   //@ try
      if (worth > best) {
        best = worth;                                 //@ best
      }
    }
  }
  return best;                                        //@ end
}
`,
      },
    },
    {
      id: 'join-both-sides',
      name: 'Join both sides of the skipped one',
      time: 'O(n)', space: 'O(n)',
      cost: 'Three walks of n steps, and two lists of n numbers.',
      idea: [
        'Decide first which episode is skipped, say episode `i`. Then you watch something that ends right before it, and something that begins right behind it. The two parts do not depend on each other, so take the best of each.',
        'Write down for every episode the largest total of a stretch that **ends** there. One walk from the left does it: go on with the stretch before, if that has more than 0, or begin anew. A walk from the right gives the largest total that **begins** at each episode.',
        'Then try every `i` as the skipped one, and add the number before it and the number behind it. Without a skip, the largest number of the first list is the best.',
      ],
      right: 'Every choice skips no episode or exactly one. Without a skip it is a plain stretch, and the first list knows the best for each end. With a skip at i it falls into two parts beside i, and each part is at most what the lists say. So no choice is better than what was tried. A skip at the first or last watched episode is the same as a shorter stretch.',
      use: 'When you want to know which episode to skip, or for each episode what skipping it would bring.',
      views: { fun: { type: 'row', label: 'fun per episode' }, ends: { type: 'row', label: 'ends: the best that ends here', index: false }, begins: { type: 'row', label: 'begins: the best that begins here', index: false } },
      *steps({ fun }) {
        const n = fun.length, ends = Array(n).fill(''), begins = Array(n).fill('')
        const word = (from, x, sum) => (from > 0 ? `The stretch beside it brings ${from}: ${plus(from, x)} = ${signed(sum)}.` : `The stretch beside it brings ${signed(from)}, so leave it out: ${signed(sum)}.`)
        for (let i = 0; i < n; i++) {
          const from = i ? ends[i - 1] : 0
          ends[i] = Math.max(from, 0) + fun[i]
          yield { at: i ? 'left' : 'copy', say: i ? `Episode ${i}, from the left. ${word(from, fun[i], ends[i])}` : `From the left. What ends at episode 0 is only this episode: ${signed(fun[0])}.`, vars: {}, fun: { cells: fun, at: { i }, tone: { now: [i] } }, ends: { cells: ends, tone: { now: [i], pair: i ? [i - 1] : [] } }, begins: { cells: begins } }
        }
        for (let i = n - 1; i >= 0; i--) {
          const from = i < n - 1 ? begins[i + 1] : 0
          begins[i] = Math.max(from, 0) + fun[i]
          yield { at: i < n - 1 ? 'back' : 'copy', say: i < n - 1 ? `Episode ${i}, from the right. ${word(from, fun[i], begins[i])}` : `From the right. What begins at the last episode is only this one: ${signed(fun[i])}.`, vars: {}, fun: { cells: fun, at: { i }, tone: { now: [i] } }, ends: { cells: ends }, begins: { cells: begins, tone: { now: [i], pair: i < n - 1 ? [i + 1] : [] } } }
        }
        let best = Math.max(...ends)
        yield { at: 'plain', say: `Without a skip, the largest number of the first list is the best: ${signed(best)}.`, vars: { best }, fun: { cells: fun }, ends: { cells: ends, tone: { good: [ends.indexOf(best)] } }, begins: { cells: begins } }
        for (let i = 1; i < n - 1; i++) {
          const joined = ends[i - 1] + begins[i + 1], better = joined > best
          if (better) best = joined
          yield { at: better ? ['join', 'best'] : 'join', say: `Skip episode ${i}, the ${signed(fun[i])}: ${plus(ends[i - 1], begins[i + 1])} = ${signed(joined)}. ${better ? 'The best so far.' : `Not more than ${signed(best)}.`}`, vars: { best }, fun: { cells: fun, at: { i }, tone: { gone: [i] } }, ends: { cells: ends, tone: { [better ? 'good' : 'pair']: [i - 1] } }, begins: { cells: begins, tone: { [better ? 'good' : 'pair']: [i + 1] } } }
        }
        yield { at: 'end', say: `Every skip was tried. The most fun you can have is ${signed(best)}.`, vars: { best }, fun: { cells: fun }, ends: { cells: ends }, begins: { cells: begins } }
        return best
      },
      code: {
        python: `
def most_fun(fun):
    n = len(fun)
    ends, begins = fun[:], fun[:]                     #@ copy
    for i in range(1, n):
        ends[i] = max(ends[i - 1], 0) + fun[i]        #@ left
    for i in range(n - 2, -1, -1):
        begins[i] = max(begins[i + 1], 0) + fun[i]    #@ back
    best = max(ends)                                  #@ plain
    for i in range(1, n - 1):
        joined = ends[i - 1] + begins[i + 1]          #@ join
        if joined > best:
            best = joined                             #@ best
    return best                                       #@ end
`,
        js: `
function mostFun(fun) {
  const n = fun.length, ends = [...fun], begins = [...fun];   //@ copy
  for (let i = 1; i < n; i++) {
    ends[i] = Math.max(ends[i - 1], 0) + fun[i];      //@ left
  }
  for (let i = n - 2; i >= 0; i--) {
    begins[i] = Math.max(begins[i + 1], 0) + fun[i];  //@ back
  }
  let best = ends[0];
  for (const total of ends) best = Math.max(best, total);   //@ plain
  for (let i = 1; i < n - 1; i++) {
    const joined = ends[i - 1] + begins[i + 1];       //@ join
    if (joined > best) {
      best = joined;                                  //@ best
    }
  }
  return best;                                        //@ end
}
`,
        java: `
class Solution {
  static int mostFun(int[] fun) {
    int n = fun.length;
    int[] ends = fun.clone(), begins = fun.clone();   //@ copy
    for (int i = 1; i < n; i++) {
      ends[i] = Math.max(ends[i - 1], 0) + fun[i];    //@ left
    }
    for (int i = n - 2; i >= 0; i--) {
      begins[i] = Math.max(begins[i + 1], 0) + fun[i];   //@ back
    }
    int best = ends[0];
    for (int total : ends) best = Math.max(best, total);   //@ plain
    for (int i = 1; i < n - 1; i++) {
      int joined = ends[i - 1] + begins[i + 1];       //@ join
      if (joined > best) {
        best = joined;                                //@ best
      }
    }
    return best;                                      //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostFun(const vector<int>& fun) {
  int n = fun.size();
  vector<int> ends = fun, begins = fun;               //@ copy
  for (int i = 1; i < n; i++) {
    ends[i] = max(ends[i - 1], 0) + fun[i];           //@ left
  }
  for (int i = n - 2; i >= 0; i--) {
    begins[i] = max(begins[i + 1], 0) + fun[i];       //@ back
  }
  int best = *max_element(ends.begin(), ends.end());  //@ plain
  for (int i = 1; i < n - 1; i++) {
    int joined = ends[i - 1] + begins[i + 1];         //@ join
    if (joined > best) {
      best = joined;                                  //@ best
    }
  }
  return best;                                        //@ end
}
`,
      },
    },
    {
      id: 'two-totals',
      name: 'Two totals travel along',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk with a few additions and comparisons per episode. Three numbers are remembered.',
      idea: [
        'Two friends go through the series together. Ann never skips: her total `whole` is the best that ends here with nothing left out. Bob may have used his one skip: his total is `one`.',
        'A new episode comes with the fun `x`. Bob has two choices. He watches it and adds `x` to his total. Or he skips it, and then he had not skipped before: **he stands where Ann stood a step ago**. He takes the larger total.',
        'Then Ann takes her step. She watches the episode, either going on or beginning anew with it. After each episode compare both totals with the best so far.',
      ],
      right: 'Look at the best choice with a skip that ends here. Either the skip was earlier, and then without the last episode it is a best choice of the same kind, one step shorter. Or the skip is right here, and then what remains has no skip and ends one step before. These are the two cases Bob compares. Bob has to go first, because he needs Ann’s total from before her step.',
      use: 'The usual way. It reads each number once, and it can be extended to two or three skips with one more total each.',
      views: { ann: { type: 'row', label: 'whole: Ann skips nothing' }, bob: { type: 'row', label: 'one: Bob may skip one', index: false } },
      *steps({ fun }) {
        const n = fun.length
        let whole = fun[0], one = fun[0], best = fun[0], start = 0, bob = { from: 0, skip: null }
        const rows = (i, who, tone = 'now', other = 'kept') => ({
          ann: { cells: fun, at: { i }, tone: { [who === 'ann' ? tone : other]: range(start, who === 'ann' || i === 0 ? i + 1 : i) }, span: {} },
          bob: { cells: fun, tone: { [who === 'bob' ? tone : other]: range(bob.from, i + 1).filter((p) => p !== bob.skip), gone: bob.skip === null ? [] : [bob.skip] } },
        })
        yield { at: 'begin', say: `Both watch episode 0 and have ${signed(whole)}. Bob still has his skip.`, vars: { whole, one, best }, ...rows(0, 'ann') }
        for (let i = 1; i < n; i++) {
          const x = fun[i], watch = one + x, skips = whole > watch, before = one
          if (skips) { one = whole; bob = { from: start, skip: i } } else one = watch
          yield {
            at: 'bob',
            say: `Bob: watch it, ${plus(before, x)} = ${signed(watch)}, or skip it and take Ann’s ${signed(whole)}. He ${skips ? 'skips' : 'watches'}.`,
            vars: { whole, one, best }, ...rows(i, 'bob'),
          }
          const old = whole, fresh = whole <= 0
          if (fresh) { whole = x; start = i } else whole += x
          const top = Math.max(one, whole), more = top > best
          if (more) best = top
          yield {
            at: ['ann', 'best'],
            say: `Ann: ${fresh ? `her ${signed(old)} from before ${old ? 'would only do harm' : 'brings nothing'}, so she begins anew with ${signed(x)}` : `she goes on, ${plus(old, x)} = ${signed(whole)}`}.${more ? ` ${whole === top ? 'That' : `Bob’s ${signed(top)}`} is the best so far.` : ''}`,
            vars: { whole, one, best }, ...rows(i, 'ann', more && whole === top ? 'good' : 'now', more && whole < top ? 'good' : 'kept'),
          }
        }
        yield { at: 'end', say: `The series is over. The most fun was ${signed(best)}.`, vars: { whole, one, best }, ann: { cells: fun }, bob: { cells: fun } }
        return best
      },
      code: {
        python: `
def most_fun(fun):
    whole = one = best = fun[0]          #@ begin
    for i in range(1, len(fun)):
        one = max(one + fun[i], whole)   #@ bob
        whole = max(whole, 0) + fun[i]   #@ ann
        best = max(best, one, whole)     #@ best
    return best                          #@ end
`,
        js: `
function mostFun(fun) {
  let whole = fun[0], one = fun[0], best = fun[0];   //@ begin
  for (let i = 1; i < fun.length; i++) {
    one = Math.max(one + fun[i], whole);             //@ bob
    whole = Math.max(whole, 0) + fun[i];             //@ ann
    best = Math.max(best, one, whole);               //@ best
  }
  return best;                                       //@ end
}
`,
        java: `
class Solution {
  static int mostFun(int[] fun) {
    int whole = fun[0], one = fun[0], best = fun[0];   //@ begin
    for (int i = 1; i < fun.length; i++) {
      one = Math.max(one + fun[i], whole);             //@ bob
      whole = Math.max(whole, 0) + fun[i];             //@ ann
      best = Math.max(best, Math.max(one, whole));     //@ best
    }
    return best;                                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostFun(const vector<int>& fun) {
  int n = fun.size();
  int whole = fun[0], one = fun[0], best = fun[0];   //@ begin
  for (int i = 1; i < n; i++) {
    one = max(one + fun[i], whole);                  //@ bob
    whole = max(whole, 0) + fun[i];                  //@ ann
    best = max(best, max(one, whole));               //@ best
  }
  return best;                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Finds the best stretch first and then strikes its smallest number',
      js: `
function mostFun(fun) {
  let best = -Infinity, answer = -Infinity;
  for (let first = 0; first < fun.length; first++) {
    let total = 0, least = Infinity;
    for (let last = first; last < fun.length; last++) {
      total += fun[last];
      least = Math.min(least, fun[last]);
      if (total > best) {
        best = total;
        answer = last > first && least < 0 ? total - least : total;
      }
    }
  }
  return answer;
}
`,
    },
    {
      name: 'Lets Ann go first, so Bob never skips anything',
      js: `
function mostFun(fun) {
  let whole = fun[0], one = fun[0], best = fun[0];
  for (let i = 1; i < fun.length; i++) {
    whole = Math.max(whole, 0) + fun[i];
    one = Math.max(one + fun[i], whole);
    best = Math.max(best, one, whole);
  }
  return best;
}
`,
    },
    {
      name: 'Skips as often as it likes',
      js: `
function mostFun(fun) {
  let one = fun[0], best = fun[0];
  for (let i = 1; i < fun.length; i++) {
    one = Math.max(one + fun[i], one, fun[i]);
    best = Math.max(best, one);
  }
  return best;
}
`,
    },
    {
      name: 'Skips the only episode and says 0',
      js: `
function mostFun(fun) {
  let whole = 0, one = 0, best = 0;
  for (const x of fun) {
    one = Math.max(one + x, whole);
    whole = Math.max(whole, 0) + x;
    best = Math.max(best, one, whole);
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'First the best stretch, then the skip', text: 'The best stretch without a skip stops in front of a very bad episode. That is exactly the one worth skipping. So the skip has to take part from the beginning, not at the end.', wrong: 'Finds the best stretch first and then strikes its smallest number', shows: { fun: [5, -9, 6] } },
    { title: 'The wrong order of the two updates', text: 'To skip an episode, Bob needs Ann’s total from before it. If Ann has watched it already, her total contains it, and then nothing was skipped.', wrong: 'Lets Ann go first, so Bob never skips anything', shows: { fun: [4, -3, 4] } },
    { title: 'Skipping again and again', text: 'If Bob may keep his own total when he skips, nothing counts how often he does it. Taking over Ann’s total is what makes the skip a single one.', wrong: 'Skips as often as it likes', shows: { fun: [3, -1, 3, -1, 3] } },
    { title: 'An evening without an episode', text: 'If all episodes are bad, an empty evening with 0 looks best, but it is not allowed. Begin with the first episode, not with 0.', wrong: 'Skips the only episode and says 0', shows: { fun: [-3, -2] } },
  ],
  questions: [
    { q: 'How much can one skip bring at most?', a: 'It can double the fun, but never more. What is left and right of the skipped episode are two stretches without a skip, and neither of them is worth more than the best one of its kind. In the first example the skip lifts the fun from 6 to 11.' },
    { q: 'What changes with two or three skips?', a: 'One more friend for each skip. Everyone watches on, or skips and takes over the total of the friend with one skip less, from before this step. For k skips that is k + 1 totals and O(n · k) steps.' },
    { q: 'How do I find out which episode was skipped?', a: 'Note with Bob’s total where his skip was, and change the note whenever he skips anew. When the best total changes to Bob’s, copy the note. Or use the way that joins both sides: there the skipped place is the loop variable.' },
    { q: 'Is the skipped number always negative?', a: 'If a skip helps at all, yes. Leaving out a positive number inside of a stretch only makes the total smaller. A 0 can be skipped or watched, it is the same.' },
    { q: 'Why is this called dynamic programming?', a: 'Because the best totals for the first i episodes are worked out from the best totals for one episode less, and are never worked out again. The table would have two rows, but only its last column is needed.' },
    { q: 'Is it the same as removing a number from the list first?', a: 'Yes, if you try the whole list as well. Look for the best plain stretch in it, and then again with each number taken out once. That gives the same answer, but costs one walk for each number.' },
  ],
  related: ['largest-sum-of-a-stretch', 'largest-sum-in-a-ring', 'longest-run-of-ones-with-k-flips'],
}
