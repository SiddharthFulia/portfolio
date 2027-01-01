const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const t = (x) => `${x}`.replace('-', '−')
const all = (list) => list.map(t).join(', ')
const turnPart = (list, left, right) => [...list.slice(0, left), ...list.slice(left, right + 1).reverse(), ...list.slice(right + 1)]
// The best stretch: [sum, first place, last place]
const bestOf = (list) => {
  let sum = -Infinity, from = 0, best = [-Infinity, 0, 0]
  list.forEach((x, i) => { if (sum > 0) sum += x; else { sum = x; from = i } if (sum > best[0]) best = [sum, from, i] })
  return best
}

export default {
  rank: 1007,
  title: 'Best stretch after turning one part round',
  also: ['maximum subarray sum after reversing one subarray', 'two disjoint subarrays with the largest sum', 'reverse a subarray once'],
  level: 'hard',
  sections: ['dp-sequences'],
  parts: { arrays: 'best-subarray' },
  tags: ['dynamic programming'],
  topics: ['arrays'],
  about: 'You may take out one part of a wooden train, turn it round and put it back. What is the best row of wagons then?',

  task: [
    'Every wagon of a wooden train has a number of points, and some have fewer than 0. They stand in the list `wagons`, from front to back.',
    'You may take out one part of the train, turn it round and put it back into the same gap. So the wagons of this part then stand in the opposite order. You do this once, or not at all.',
    'After that you choose some wagons that hang together, at least one, and get the sum of their points. Return the largest sum that you can reach.',
  ],
  call: {
    name: 'bestAfterTurn',
    takes: { wagons: { type: 'int[]', label: 'Points of the wagons', min: -10000, max: 10000, least: 1, upTo: 200000, most: 8 } },
    gives: 'int',
  },
  examples: [
    { in: { wagons: [3, -1, 4, -9, 5, 2] }, out: 13, why: 'Turn the last three wagons round. The train is then 3, −1, 4, 2, 5, −9, and its first five wagons bring 13. Without a turn the best is 5 + 2 = 7.' },
    { in: { wagons: [4, -1, 4] }, out: 8, why: 'Turn the last two wagons round, and both 4s hang together.' },
    { in: { wagons: [-5, -2, -7] }, out: -2, why: 'You have to choose at least one wagon, and turning changes no number. The −2 alone is the best.' },
  ],
  limits: [
    { is: '1 to 200,000 wagons', so: 'About 20 billion parts can be turned. Trying them all is out of the question, even if each took a single step.' },
    { is: 'Each wagon from -10,000 to 10,000 points', so: 'No sum goes beyond 2 billion, so 32 bits are enough.' },
  ],
  hints: [
    'Take the best row of wagons after some turn, and mark the same wagons in the old train. How many pieces do they form there?',
    'The turn itself does not have to be found. Which two pieces of the old train can be brought side by side by one turn?',
    'So two separate stretches are wanted whose sums are as large as possible together, or one alone. Cut the train at some place: what is the best on the left of it, and what on the right?',
  ],
  asks: {
    views: { wagons: { type: 'row', label: 'the train' }, turned: { type: 'row', label: 'after one turn' } },
    *steps({ wagons }) {
      const n = wagons.length, turned = turnPart(wagons, 2, 4)
      yield { say: 'Six wagons and their points. You may choose a few that hang together and add them up.', wagons: { cells: wagons }, turned: { cells: wagons.map(() => null) } }
      yield { say: 'As the train stands, the last two are the best choice: 5 + 2 = 7.', wagons: { cells: wagons, tone: { good: [4, 5] } } }
      yield { say: 'But first you may turn one part round, here the wagons with 4, −9 and 5.', wagons: { cells: wagons, span: { turn: [2, 4] } }, turned: { cells: turned, span: { turned: [2, 4] } } }
      yield { say: 'Only the order in this part has changed. Now 3 − 1 + 5 brings 7 as well, so this turn did not help.', wagons: { cells: wagons, span: { turn: [2, 4] } }, turned: { cells: turned, tone: { good: [0, 1, 2] } } }
      yield { say: 'Wagons that do not hang together cannot be chosen, and a second turn is not allowed.', wagons: { cells: wagons }, turned: { cells: turned, tone: { bad: [0, 2, 4] } } }
      yield { say: 'With a better turn you reach 13, and nobody can get more. Return 13.', wagons: { cells: wagons }, turned: { cells: range(0, n).map(() => null) } }
    },
  },
  hidden: [
    { name: 'One wagon below zero', in: { wagons: [-3] }, breaks: 'Beginning with a best sum of 0. At least one wagon has to be chosen, and there is only this one.', catches: ['Starts with a best sum of 0', 'Always takes two stretches'] },
    { name: 'All below zero', in: { wagons: [-4, -9, -2, -6] }, breaks: 'Taking two stretches in any case. A second one only makes it worse here.', catches: ['Always takes two stretches', 'Starts with a best sum of 0'] },
    { name: 'One good wagon', in: { wagons: [-3, 9, -5] }, breaks: 'The same with a good wagon in the middle. The best is this one alone, without a turn.', catches: ['Always takes two stretches'] },
    { name: 'All above zero', in: { wagons: [2, 3, 1] }, breaks: 'Two stretches that meet at a cut and both count the wagon there.', catches: ['Counts the wagon at the cut twice'] },
    { name: 'Good wagons at both ends', in: { wagons: [7, -9, -9, 8] }, breaks: 'Looking only at the train as it stands. Turning the last three wagons brings the 8 next to the 7.', catches: ['Leaves the train as it is'] },
    { name: 'Three good ones, two gaps', in: { wagons: [6, -2, 5, -2, 7] }, breaks: 'Adding up everything above zero. One turn closes one gap, so one −2 has to come along.', catches: ['Adds up everything above zero', 'Takes the best stretch, then the best of the rest'] },
    { name: 'The best one is in the way', in: { wagons: [8, -3, 9, -20, 1] }, breaks: 'Taking the best stretch first and then the best of what is left. 8 − 3 + 9 is the best one, but 8 and 9 apart bring more.', catches: ['Takes the best stretch, then the best of the rest'] },
    { name: 'Zeros', in: { wagons: [0, -1, 0, -1] }, breaks: 'Adding a second stretch without need. Two zeros and one zero are worth the same.' },
    { name: 'Largest size, 10,000 everywhere', size: 200000, make: (r, n) => ({ wagons: Array(n).fill(10000) }), want: ({ wagons }) => wagons.length * 10000, breaks: 'Trying every turn. No turn changes anything here, and the whole train brings 2 billion.', catches: ['every-turn', 'Counts the wagon at the cut twice'] },
    { name: 'Largest size, -10,000 everywhere', size: 200000, make: (r, n) => ({ wagons: Array(n).fill(-10000) }), want: () => -10000, breaks: 'A start value that is too large. Every single wagon is as bad as it can be.', catches: ['every-turn', 'Starts with a best sum of 0', 'Always takes two stretches'] },
    { name: 'Largest size, a bad pair in the middle', size: 200000, make: (r, n) => ({ wagons: range(0, n).map((i) => (i === n >> 1 || i === (n >> 1) - 1 ? -10000 : 10000)) }), want: ({ wagons }) => (wagons.length - 2) * 10000, breaks: 'Taking the best stretch first. That is the whole train with the two bad wagons, and nothing is left for a second one.', catches: ['every-turn', 'Takes the best stretch, then the best of the rest', 'Leaves the train as it is'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Trying every turn, and every rule that looks at only one good place in the train.', catches: ['every-turn', 'Leaves the train as it is', 'Adds up everything above zero'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ wagons: r.ints(n, n > 8 ? -10000 : -7, n > 8 ? 10000 : 6) }),
  worst: (n) => ({ wagons: range(0, n).map((i) => (i % 3 ? 4 : -7)) }),

  approaches: [
    {
      id: 'every-turn',
      name: 'Carry out every turn and look',
      time: 'O(n³)', space: 'O(n)',
      cost: 'There are n · (n − 1) / 2 parts of two or more wagons. For each of them the train is built anew and walked through once, n steps each time.',
      idea: [
        'A turn is given by the first and the last wagon of the part. Go through all such pairs, build the train as it looks after the turn, and find the best stretch in it.',
        'The best stretch of one train needs a single walk: keep the sum up to the current wagon, and drop it as soon as it falls below 0. Then compare the results of all turns, and of the train without a turn.',
      ],
      right: 'Every turn that changes something is tried, and the train without a turn as well. For each of these trains the walk gives its best stretch, because a beginning with a sum below 0 is never worth keeping. The largest of all these results is what was asked for.',
      use: 'To check the quick ways on trains of up to a few hundred wagons.',
      views: { wagons: { type: 'row', label: 'wagons' }, turned: { type: 'row', label: 'turned: the train after this turn' } },
      *steps({ wagons }) {
        const n = wagons.length
        let [best, a, b] = bestOf(wagons), last = wagons
        yield { at: 'begin', say: `Without a turn the best stretch brings ${t(best)}. Now try every turn.`, vars: { best }, wagons: { cells: wagons }, turned: { cells: wagons, tone: { good: range(a, b + 1) } } }
        for (let left = 0; left < n; left++) {
          for (let right = left + 1; right < n; right++) {
            const turned = turnPart(wagons, left, right), [sum, from, to] = bestOf(turned), more = sum > best
            if (more) { best = sum; a = from; b = to; last = turned }
            yield { at: ['turn', ...(more ? ['best'] : [])], say: `Turn ${left} to ${right}: the best stretch is now ${from === to ? `the ${t(turned[from])} alone` : `${all(turned.slice(from, to + 1))}, in all ${t(sum)}`}.${more ? ' That is a new best.' : ''}`, vars: { best, left, right }, wagons: { cells: wagons, span: { turn: [left, right] } }, turned: { cells: turned, tone: { [more ? 'good' : 'pair']: range(from, to + 1) } } }
          }
        }
        yield { at: 'end', say: `No turn is left. The most points are ${t(best)}.`, vars: { best }, wagons: { cells: wagons }, turned: { cells: last, tone: { good: range(a, b + 1) } } }
        return best
      },
      code: {
        python: `
def best_stretch(train):
    total = best = train[0]
    for x in train[1:]:
        total = max(total, 0) + x
        best = max(best, total)
    return best

def best_after_turn(wagons):
    n = len(wagons)
    best = best_stretch(wagons)                                      #@ begin
    for left in range(n):
        for right in range(left + 1, n):
            part = wagons[left:right + 1]                            #@ turn
            turned = wagons[:left] + part[::-1] + wagons[right + 1:] #@ turn
            points = best_stretch(turned)                            #@ turn
            if points > best:
                best = points                                        #@ best
    return best                                                      #@ end
`,
        js: `
function bestStretch(train) {
  let total = train[0], best = train[0];
  for (let i = 1; i < train.length; i++) {
    total = Math.max(total, 0) + train[i];
    best = Math.max(best, total);
  }
  return best;
}

function bestAfterTurn(wagons) {
  const n = wagons.length;
  let best = bestStretch(wagons);                                       //@ begin
  for (let left = 0; left < n; left++) {
    for (let right = left + 1; right < n; right++) {
      const part = wagons.slice(left, right + 1).reverse();             //@ turn
      const turned = [...wagons.slice(0, left), ...part, ...wagons.slice(right + 1)];  //@ turn
      const points = bestStretch(turned);                               //@ turn
      if (points > best) best = points;                                 //@ best
    }
  }
  return best;                                                          //@ end
}
`,
        java: `
class Solution {
  static int bestStretch(int[] train) {
    int total = train[0], best = train[0];
    for (int i = 1; i < train.length; i++) {
      total = Math.max(total, 0) + train[i];
      best = Math.max(best, total);
    }
    return best;
  }

  static int bestAfterTurn(int[] wagons) {
    int n = wagons.length;
    int best = bestStretch(wagons);                                     //@ begin
    for (int left = 0; left < n; left++) {
      for (int right = left + 1; right < n; right++) {
        int[] turned = wagons.clone();                                  //@ turn
        for (int i = left; i <= right; i++) turned[i] = wagons[left + right - i];  //@ turn
        int points = bestStretch(turned);                               //@ turn
        if (points > best) best = points;                               //@ best
      }
    }
    return best;                                                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int bestStretch(const vector<int>& train) {
  int total = train[0], best = train[0];
  for (size_t i = 1; i < train.size(); i++) {
    total = max(total, 0) + train[i];
    best = max(best, total);
  }
  return best;
}

int bestAfterTurn(const vector<int>& wagons) {
  int n = wagons.size();
  int best = bestStretch(wagons);                                       //@ begin
  for (int left = 0; left < n; left++) {
    for (int right = left + 1; right < n; right++) {
      vector<int> turned = wagons;                                      //@ turn
      reverse(turned.begin() + left, turned.begin() + right + 1);       //@ turn
      int points = bestStretch(turned);                                 //@ turn
      if (points > best) best = points;                                 //@ best
    }
  }
  return best;                                                          //@ end
}
`,
      },
    },
    {
      id: 'cut-the-train',
      name: 'Best on the left plus best on the right',
      time: 'O(n)', space: 'O(n)',
      cost: 'Three walks over the train, one from the front, one from the back and one over all cuts. The two lists of best sums need room for n numbers each.',
      idea: [
        'Look at two stretches of the train with a gap between them. Turn the gap together with the second stretch: now the second stretch comes first and hangs right behind the first one. So any two separate stretches can be brought together.',
        'More than two cannot. So the question becomes: which two separate stretches bring the most together, or is a single one better?',
        'Between two such stretches there is a cut. Note for every place the best stretch that lies completely before it, and the best one from it to the end. Then try every cut and add the two.',
      ],
      right: 'One turn breaks the train at no more than two places. A row of wagons chosen afterwards that lies over one end of the turned part consists of a piece outside and a piece inside, and each of them hung together before. If it lies over both ends, it holds the whole turned part and was one stretch before as well. So no choice is better than two separate stretches, and the turn above reaches every pair of them.',
      use: 'When you also want to know where the two stretches lie, or when you have the best sums from both sides anyway.',
      views: { wagons: { type: 'row', label: 'wagons, places counted from 0' }, before: { type: 'row', label: 'before: best stretch up to this wagon', index: false }, after: { type: 'row', label: 'after: best stretch from this wagon on', index: false } },
      *steps({ wagons }) {
        const n = wagons.length, upTo = range(0, n).map((i) => bestOf(wagons.slice(0, i + 1))), from = range(0, n).map((i) => bestOf(wagons.slice(i)).map((x, k) => (k ? x + i : x)))
        const before = upTo.map((x) => x[0]), after = from.map((x) => x[0]), blank = wagons.map(() => null)
        for (let i = 0; i < n; i++) {
          const [sum, a, b] = upTo[i], more = !i || sum > before[i - 1]
          yield { at: i ? 'before' : 'front', say: !i ? `The turn can join any two separate stretches. Begin with the best first one: up to place 0 it brings ${t(sum)}.` : more ? `With the ${t(wagons[i])} there is a better one: places ${a} to ${b} bring ${t(sum)}.`.replace(/places (\d+) to \1 bring/, 'place $1 alone brings') : `The ${t(wagons[i])} makes none better. The best up to here still brings ${t(sum)}.`, vars: {}, wagons: { cells: wagons, tone: { good: range(a, b + 1), ...(more ? {} : { now: [i] }) } }, before: { cells: before.map((x, k) => (k <= i ? x : null)), tone: { now: [i] } }, after: { cells: blank } }
        }
        yield { at: ['back', ...(n > 1 ? ['after'] : [])], say: 'The same from the back: for every place the best stretch that begins there or later.', vars: {}, wagons: { cells: wagons }, before: { cells: before }, after: { cells: after } }
        let best = before[n - 1], at = [range(upTo[n - 1][1], upTo[n - 1][2] + 1), []]
        for (let cut = 1; cut < n; cut++) {
          const sum = before[cut - 1] + after[cut], more = sum > best, [, a, b] = upTo[cut - 1], [, c, d] = from[cut]
          if (more) { best = sum; at = [range(a, b + 1), range(c, d + 1)] }
          yield { at: ['cut', ...(more ? ['best'] : [])], say: `Cut before place ${cut}: ${t(before[cut - 1])} on the left and ${t(after[cut])} on the right make ${t(sum)}. ${more ? 'That is the most so far.' : `Not more than ${t(best)}.`}`, vars: { best, cut }, wagons: { cells: wagons, span: { left: [0, cut - 1, 'kept'], right: [cut, n - 1, 'pair'] }, tone: { [more ? 'good' : 'now']: [...range(a, b + 1), ...range(c, d + 1)] } }, before: { cells: before, tone: { now: [cut - 1] } }, after: { cells: after, tone: { now: [cut] } } }
        }
        yield { at: 'end', say: at[1].length ? `All cuts are tried. These two pieces bring ${t(best)}, and one turn puts them side by side.` : `No pair of stretches beats the best single one. It brings ${t(best)}.`, vars: { best }, wagons: { cells: wagons, tone: { good: at.flat() } }, before: { cells: before }, after: { cells: after } }
        return best
      },
      code: {
        python: `
def best_after_turn(wagons):
    n = len(wagons)
    before, after = wagons[:], wagons[:]
    total = wagons[0]                                #@ front
    for i in range(1, n):                            #@ before
        total = max(total, 0) + wagons[i]            #@ before
        before[i] = max(before[i - 1], total)        #@ before
    total = wagons[n - 1]                            #@ back
    for i in range(n - 2, -1, -1):                   #@ after
        total = max(total, 0) + wagons[i]            #@ after
        after[i] = max(after[i + 1], total)          #@ after
    best = before[n - 1]
    for cut in range(1, n):
        points = before[cut - 1] + after[cut]        #@ cut
        if points > best:                            #@ cut
            best = points                            #@ best
    return best                                      #@ end
`,
        js: `
function bestAfterTurn(wagons) {
  const n = wagons.length, before = [...wagons], after = [...wagons];
  let total = wagons[0];                             //@ front
  for (let i = 1; i < n; i++) {                      //@ before
    total = Math.max(total, 0) + wagons[i];          //@ before
    before[i] = Math.max(before[i - 1], total);      //@ before
  }
  total = wagons[n - 1];                             //@ back
  for (let i = n - 2; i >= 0; i--) {                 //@ after
    total = Math.max(total, 0) + wagons[i];          //@ after
    after[i] = Math.max(after[i + 1], total);        //@ after
  }
  let best = before[n - 1];
  for (let cut = 1; cut < n; cut++) {
    const points = before[cut - 1] + after[cut];     //@ cut
    if (points > best) best = points;                //@ cut best
  }
  return best;                                       //@ end
}
`,
        java: `
class Solution {
  static int bestAfterTurn(int[] wagons) {
    int n = wagons.length;
    int[] before = wagons.clone(), after = wagons.clone();
    int total = wagons[0];                           //@ front
    for (int i = 1; i < n; i++) {                    //@ before
      total = Math.max(total, 0) + wagons[i];        //@ before
      before[i] = Math.max(before[i - 1], total);    //@ before
    }
    total = wagons[n - 1];                           //@ back
    for (int i = n - 2; i >= 0; i--) {               //@ after
      total = Math.max(total, 0) + wagons[i];        //@ after
      after[i] = Math.max(after[i + 1], total);      //@ after
    }
    int best = before[n - 1];
    for (int cut = 1; cut < n; cut++) {
      int points = before[cut - 1] + after[cut];     //@ cut
      if (points > best) best = points;              //@ cut best
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int bestAfterTurn(const vector<int>& wagons) {
  int n = wagons.size();
  vector<int> before = wagons, after = wagons;
  int total = wagons[0];                             //@ front
  for (int i = 1; i < n; i++) {                      //@ before
    total = max(total, 0) + wagons[i];               //@ before
    before[i] = max(before[i - 1], total);           //@ before
  }
  total = wagons[n - 1];                             //@ back
  for (int i = n - 2; i >= 0; i--) {                 //@ after
    total = max(total, 0) + wagons[i];               //@ after
    after[i] = max(after[i + 1], total);             //@ after
  }
  int best = before[n - 1];
  for (int cut = 1; cut < n; cut++) {
    int points = before[cut - 1] + after[cut];       //@ cut
    if (points > best) best = points;                //@ cut best
  }
  return best;                                       //@ end
}
`,
      },
    },
    {
      id: 'carry-two',
      name: 'Carry one and two stretches along',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk with four numbers to remember. Each wagon takes a few comparisons and two additions.',
      idea: [
        'The task is the same as before: the best two separate stretches, or one alone. This time the walk goes through the train once and remembers only what the next wagon needs.',
        '`one` is the best single stretch that ends at this wagon. `gap` is the best single stretch that ended anywhere up to here, kept for a second one that may begin later. `two` is the best of at most two stretches of which the last one ends here.',
        'A new wagon joins the last stretch of `two`, or it begins a second one behind `gap`, or it begins all over again. The best of these three is the new `two`.',
      ],
      right: 'Take the best choice whose last stretch ends at this wagon. Either the wagon before belongs to the same stretch, then the rest is the best choice for that wagon. Or a second stretch begins here, then the first one is any stretch that ended earlier, and `gap` is the best of these. Or nothing came before. No other case exists, so `two` is right at every wagon, and the largest `two` is the answer.',
      use: 'The shortest way, and it works while the wagons roll by. For three or more stretches add two more numbers for each.',
      views: { wagons: { type: 'row', label: 'wagons' } },
      *steps({ wagons }) {
        const n = wagons.length
        let one = wagons[0], gap = one, two = one, best = one, oneAt = [0, 0], gapAt = oneAt, twoAt = [oneAt], bestAt = twoAt
        const marks = (at) => (at.length > 1 ? { first: [...at[0], 'kept'], second: [...at[1], 'now'] } : { one: [...at[0], 'kept'] })
        yield { at: 'begin', say: `The first wagon is the only stretch so far. It brings ${t(one)}, and everything begins with that.`, vars: { one, gap, two, best }, wagons: { cells: wagons, span: marks(twoAt) } }
        for (let i = 1; i < n; i++) {
          const x = wagons[i], [oldTwo, oldGap] = [two, gap], begins = gap > two && gap > 0, fresh = two <= 0 && gap <= 0
          two = Math.max(two, gap, 0) + x
          twoAt = fresh ? [[i, i]] : begins ? [gapAt, [i, i]] : [...twoAt.slice(0, -1), [twoAt.at(-1)[0], i]]
          oneAt = one > 0 ? [oneAt[0], i] : [i, i]
          one = Math.max(one, 0) + x
          const moreGap = one > gap, more = two > best
          if (moreGap) { gap = one; gapAt = oneAt }
          if (more) { best = two; bestAt = twoAt }
          const how = fresh ? `Nothing before is worth keeping. Begin again with the ${t(x)}.`
            : begins ? `gap held ${oldGap}, more than going on would bring. Begin a second stretch here: ${oldGap} ${x < 0 ? '−' : '+'} ${Math.abs(x)} = ${t(two)}.`
              : `The ${t(x)} joins the last stretch: ${t(oldTwo)} ${x < 0 ? '−' : '+'} ${Math.abs(x)} = ${t(two)}.`
          const then = more ? (moreGap ? ` A new best, and gap rises to ${gap}.` : ' A new best.') : x < 0 && gap > two && gap > 0 ? ` gap still holds ${gap} for a second one behind it.` : ''
          yield { at: ['second', 'first', ...(more ? ['best'] : [])], say: how + then, vars: { one, gap, two, best }, wagons: { cells: wagons, span: marks(twoAt), tone: { [more ? 'good' : x < 0 ? 'bad' : 'now']: [i] } } }
        }
        yield { at: 'end', say: bestAt.length > 1 ? `The best were two stretches with ${t(best)} together. One turn brings them side by side.` : `The best was a single stretch with ${t(best)}. It needs no turn.`, vars: { best }, wagons: { cells: wagons, span: marks(bestAt), tone: { good: bestAt.flatMap(([a, b]) => range(a, b + 1)) } } }
        return best
      },
      code: {
        python: `
def best_after_turn(wagons):
    one = gap = two = best = wagons[0]         #@ begin
    for x in wagons[1:]:
        two = max(two, gap, 0) + x             #@ second
        one = max(one, 0) + x                  #@ first
        gap = max(gap, one)                    #@ first
        if two > best:
            best = two                         #@ best
    return best                                #@ end
`,
        js: `
function bestAfterTurn(wagons) {
  let one = wagons[0], gap = one, two = one, best = one;  //@ begin
  for (let i = 1; i < wagons.length; i++) {
    two = Math.max(two, gap, 0) + wagons[i];              //@ second
    one = Math.max(one, 0) + wagons[i];                   //@ first
    gap = Math.max(gap, one);                             //@ first
    if (two > best) best = two;                           //@ best
  }
  return best;                                            //@ end
}
`,
        java: `
class Solution {
  static int bestAfterTurn(int[] wagons) {
    int one = wagons[0], gap = one, two = one, best = one;  //@ begin
    for (int i = 1; i < wagons.length; i++) {
      two = Math.max(Math.max(two, gap), 0) + wagons[i];    //@ second
      one = Math.max(one, 0) + wagons[i];                   //@ first
      gap = Math.max(gap, one);                             //@ first
      if (two > best) best = two;                           //@ best
    }
    return best;                                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int bestAfterTurn(const vector<int>& wagons) {
  int one = wagons[0], gap = one, two = one, best = one;  //@ begin
  for (size_t i = 1; i < wagons.size(); i++) {
    two = max({two, gap, 0}) + wagons[i];                 //@ second
    one = max(one, 0) + wagons[i];                        //@ first
    gap = max(gap, one);                                  //@ first
    if (two > best) best = two;                           //@ best
  }
  return best;                                            //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Leaves the train as it is',
      js: `
function bestAfterTurn(wagons) {
  let sum = wagons[0], best = wagons[0];
  for (let i = 1; i < wagons.length; i++) {
    sum = Math.max(sum, 0) + wagons[i];
    best = Math.max(best, sum);
  }
  return best;
}
`,
    },
    {
      name: 'Adds up everything above zero',
      js: `
function bestAfterTurn(wagons) {
  const good = wagons.filter((x) => x > 0);
  if (!good.length) return wagons.reduce((a, b) => Math.max(a, b));
  return good.reduce((a, b) => a + b, 0);
}
`,
    },
    {
      name: 'Takes the best stretch, then the best of the rest',
      js: `
function bestAfterTurn(wagons) {
  const bestIn = (from, to) => {
    let sum = 0, begin = from, best = { sum: -Infinity, a: from, b: from };
    for (let i = from; i < to; i++) {
      if (sum <= 0) { sum = wagons[i]; begin = i; } else sum += wagons[i];
      if (sum > best.sum) best = { sum, a: begin, b: i };
    }
    return best;
  };
  const first = bestIn(0, wagons.length);
  const second = Math.max(bestIn(0, first.a).sum, bestIn(first.b + 1, wagons.length).sum);
  return first.sum + Math.max(0, second);
}
`,
    },
    {
      name: 'Counts the wagon at the cut twice',
      js: `
function bestAfterTurn(wagons) {
  const n = wagons.length, before = [...wagons], after = [...wagons];
  for (let i = 1, sum = wagons[0]; i < n; i++) {
    sum = Math.max(sum, 0) + wagons[i];
    before[i] = Math.max(before[i - 1], sum);
  }
  for (let i = n - 2, sum = wagons[n - 1]; i >= 0; i--) {
    sum = Math.max(sum, 0) + wagons[i];
    after[i] = Math.max(after[i + 1], sum);
  }
  let best = before[n - 1];
  for (let cut = 1; cut < n; cut++) best = Math.max(best, before[cut] + after[cut]);
  return best;
}
`,
    },
    {
      name: 'Always takes two stretches',
      js: `
function bestAfterTurn(wagons) {
  let one = wagons[0], gap = one, two = -Infinity, best = -Infinity;
  for (let i = 1; i < wagons.length; i++) {
    two = Math.max(two, gap) + wagons[i];
    one = Math.max(one, 0) + wagons[i];
    gap = Math.max(gap, one);
    best = Math.max(best, two);
  }
  return best === -Infinity ? 0 : best;
}
`,
    },
    {
      name: 'Starts with a best sum of 0',
      js: `
function bestAfterTurn(wagons) {
  let one = 0, gap = 0, two = 0, best = 0;
  for (const x of wagons) {
    two = Math.max(two, gap) + x;
    one = Math.max(one, 0) + x;
    gap = Math.max(gap, one);
    best = Math.max(best, two);
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Adding up everything that is good', text: 'One turn closes one gap, not all of them. With three good wagons and two bad ones between them, one of the bad ones has to come along or one of the good ones stays behind.', wrong: 'Adds up everything above zero', shows: { wagons: [6, -2, 5, -2, 7] } },
    { title: 'Taking the best stretch first', text: 'The best single stretch may run through a bad wagon to reach the next good one. As one of two stretches it should stop before that wagon. So the two have to be chosen together.', wrong: 'Takes the best stretch, then the best of the rest', shows: { wagons: [4, -1, 4] } },
    { title: 'Two stretches that share a wagon', text: 'A wagon can be chosen only once. When you cut the train, the left part ends one wagon before the right part begins.', wrong: 'Counts the wagon at the cut twice', shows: { wagons: [2, 3, 1] } },
    { title: 'Insisting on a second stretch', text: 'With a single good wagon, or with none at all, a second stretch costs points. “At most two” is the rule, and one is the least.', wrong: 'Always takes two stretches', shows: { wagons: [-3, 9, -5] } },
  ],
  questions: [
    { q: 'How do I find the part that has to be turned?', a: 'Remember where the two stretches lie. Turn everything from the first wagon behind the first stretch to the last wagon of the second one. The second stretch then hangs directly behind the first, only back to front, and its sum is the same.' },
    { q: 'What if I may turn two parts?', a: 'The second turn can bring a third stretch next to the other two. So with k turns the best k + 1 separate stretches are wanted. For a large k a table gets too big, and a heap that joins neighbouring stretches does it faster.' },
    { q: 'Does it matter that the second stretch is turned round as well?', a: 'No. A sum does not depend on the order of its numbers. That is why only the places where stretches begin and end count, and not what the train looks like in between.' },
    { q: 'Is the best stretch always made of two pieces?', a: 'No. If all wagons bring points, the whole train is best. If all take points away, the one that takes the least is best. In both cases no turn helps.' },
  ],
  related: ['largest-sum-of-a-stretch', 'largest-stretch-with-one-left-out', 'largest-sum-in-a-ring', 'at-most-k-trades'],
}
