const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const sumOf = (xs) => xs.reduce((s, x) => s + x, 0)
const treats = (n) => (n === 1 ? '1 treat' : `${n} treats`)

export default {
  rank: 362,
  title: 'Fair shares by rating',
  also: ['candy', 'distribute candy to children', 'fewest gifts with ratings'],
  level: 'hard',
  sections: ['arrays'],
  tags: ['greedy'],
  topics: [],
  about: 'Whoever has more points than a neighbour must get more treats. Hand out as few as possible without breaking this rule.',

  task: [
    'After a show the dogs stand side by side, and the dog at place `i` has `points[i]` points. Now treats are handed out. Every dog gets at least one. And a dog with more points than the dog right beside it has to get more treats than that one. This holds on both sides.',
    'If two neighbours have the same number of points, the rule says nothing about them: one may get more than the other. Return the smallest number of treats that is enough for all dogs together.',
  ],
  call: {
    name: 'fewestTreats',
    takes: { points: { type: 'int[]', label: 'Points of the dogs', min: 0, max: 1000000, least: 1, upTo: 20000, most: 9 } },
    gives: 'int',
  },
  examples: [
    { in: { points: [4, 6, 9, 7, 5, 2, 3, 3] }, out: 16, why: '1, 2, 4, 3, 2, 1, 2, 1 makes 16. The dog with 9 points needs 4, because three dogs in a row fall off to its right.' },
    { in: { points: [5, 5, 5] }, out: 3, why: 'No dog has more points than its neighbour, so one treat each is enough.' },
    { in: { points: [1, 8, 3, 6] }, out: 6, why: '1, 2, 1, 2. The 8 and the 6 get the same, since they are no neighbours.' },
  ],
  limits: [
    { is: '1 to 20,000 dogs', so: 'If the points fall all the way, the total is about 200 million. That still fits into 32 bits.' },
    { is: '0 to 1,000,000 points for each dog', so: 'How large a difference is does not matter, only who has more.' },
  ],
  hints: [
    'Which dogs can do with a single treat? And what does that mean for the dogs beside them?',
    'Look at the rule for left neighbours only. One walk from left to right gives the smallest shares that keep it. What would the other half of the rule need?',
    'You have two smallest shares for each dog, one for each side. Which number keeps both halves of the rule and is not larger than needed?',
  ],
  asks: {
    views: { points: { type: 'row', label: 'points', bars: true, index: false }, share: { type: 'row', label: 'treats', index: false } },
    *steps({ points }) {
      const none = points.map(() => '')
      const draw = (say, share, tone = {}, look = tone) => ({ say, points: { cells: points, tone }, share: { cells: share, tone: look } })
      yield draw('Eight dogs in a row. The higher the bar, the more points a dog has.', none)
      yield draw('One treat for each dog is not allowed. The dog with 6 points has to get more than the one with 4 beside it.', points.map(() => 1), { bad: [0, 1] })
      yield draw('The rule looks to both sides. The dog with 9 has more points than both neighbours, so it needs more treats than both.', ['', 2, 3, 2, '', '', '', ''], { good: [2], pair: [1, 3] })
      yield draw('The last two have 3 points each. Then the rule says nothing, and one may get more than the other.', ['', '', '', '', '', '', 2, 1], { pair: [6, 7] })
      yield draw('This hand-out keeps the rule for all neighbours, and it cannot be done with fewer.', [1, 2, 4, 3, 2, 1, 2, 1], { good: range(0, 8) })
      yield draw('Only the total is asked for: 1 + 2 + 4 + 3 + 2 + 1 + 2 + 1 = 16.', [1, 2, 4, 3, 2, 1, 2, 1], { good: range(0, 8) })
    },
  },
  cases: [
    { name: 'One dog', in: { points: [7] } },
    { name: 'Rising all the way', in: { points: [1, 2, 3, 4, 5] } },
    { name: 'Falling all the way', in: { points: [9, 7, 4, 2, 0] } },
    { name: 'The left side is longer', in: { points: [1, 2, 3, 4, 1] } },
    { name: 'Both sides equally long', in: { points: [2, 5, 8, 5, 2] } },
    { name: 'Equal ones on top', in: { points: [3, 6, 6, 4, 1] } },
    { name: 'Two valleys', in: { points: [5, 1, 4, 9, 6, 2, 8] } },
    { name: 'A large difference is one treat more', in: { points: [0, 1000000, 999999] } },
    { name: 'Equal ones in a valley', in: { points: [6, 2, 2, 7, 3] } },
  ],
  large: [1000, 20000],
  random: (r, n = r.int(1, 9)) => ({ points: r.ints(n, 0, n > 9 ? 1000000 : r.pick([3, 6, 9])) }),
  worst: (n) => ({ points: range(0, n).map((i) => n - 1 - i) }),

  approaches: [
    {
      id: 'raise-until-fair',
      name: 'Raise shares until nobody complains',
      time: 'O(n²)', space: 'O(n)',
      cost: 'One walk repairs all neighbours it meets, but in a falling row it repairs only one dog that stays right. Then up to n walks are needed.',
      idea: [
        'Give each dog one treat. Then walk along the row and compare neighbours. If a dog has more points than its neighbour but not more treats, raise its share to one more than the neighbour has.',
        'A raise can wrong another neighbour that was content before. So walk again, until a walk finds nothing to raise.',
      ],
      right: 'A share is raised only when the rule demands it: whatever the hand-out is in the end, this dog needs at least that many. So no share ever gets larger than necessary. When a walk changes nothing, the rule holds everywhere. The smallest shares that are possible have then been found, for every dog at once.',
      use: 'To check another solution, and for rules that are more tangled than a row, such as dogs standing in a circle.',
      views: { points: { type: 'row', label: 'points', bars: true, index: false }, share: { type: 'row', label: 'share: treats so far', index: false } },
      *steps({ points }) {
        const n = points.length, share = points.map(() => 1)
        let round = 0, raised = true
        const draw = (at, say, tone = {}, look = {}) => ({ at, say, vars: { round, total: sumOf(share) }, points: { cells: points, tone }, share: { cells: share, tone: look } })
        yield draw('begin', 'Every dog has to get at least one treat, so begin with one each. Now look for dogs that have a right to more.')
        while (raised) {
          raised = false
          round++
          const changed = new Set()
          for (let i = 0; i < n; i++) for (const j of [i - 1, i + 1]) if (j >= 0 && j < n && points[i] > points[j] && share[i] <= share[j]) {
            share[i] = share[j] + 1
            raised = true
            changed.add(i)
            if (round === 1) yield draw('raise', `${points[i]} points are more than the ${points[j]} ${j < i ? 'on the left' : 'on the right'}, but the dog has no more treats. Raise it to ${share[i]}.`, { now: [i], pair: [j] }, { good: [i], pair: [j] })
          }
          if (round > 1 && raised) yield draw(['again', 'raise'], `Walk ${round}: the last raises wronged the dog${changed.size > 1 ? 's' : ''} with ${spoken([...changed].map((i) => points[i]))}. ${changed.size > 1 ? 'They have' : 'It has'} to get more again.`, { now: [...changed] }, { good: [...changed] })
        }
        yield draw('again', `Walk ${round} finds nothing to raise, so the rule holds everywhere.`, {}, { kept: range(0, n) })
        yield draw('end', `${share.join(' + ')} = ${sumOf(share)}. No share was raised without need, so this is the smallest total.`, {}, { good: range(0, n) })
        return sumOf(share)
      },
      code: {
        python: `
def fewest_treats(points):
    n = len(points)
    share = [1] * n                                  #@ begin
    raised = True
    while raised:                                    #@ again
        raised = False
        for i in range(n):
            for j in (i - 1, i + 1):
                if 0 <= j < n and points[i] > points[j] and share[i] <= share[j]:   #@ raise
                    share[i] = share[j] + 1          #@ raise
                    raised = True
    return sum(share)                                #@ end
`,
        js: `
function fewestTreats(points) {
  const n = points.length;
  const share = new Array(n).fill(1);                //@ begin
  let raised = true;
  while (raised) {                                   //@ again
    raised = false;
    for (let i = 0; i < n; i++) {
      if (i > 0 && points[i] > points[i - 1] && share[i] <= share[i - 1]) {
        share[i] = share[i - 1] + 1;                 //@ raise
        raised = true;
      }
      if (i + 1 < n && points[i] > points[i + 1] && share[i] <= share[i + 1]) {
        share[i] = share[i + 1] + 1;                 //@ raise
        raised = true;
      }
    }
  }
  return share.reduce((a, b) => a + b, 0);           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestTreats(int[] points) {
    int n = points.length;
    int[] share = new int[n];
    Arrays.fill(share, 1);                           //@ begin
    boolean raised = true;
    while (raised) {                                 //@ again
      raised = false;
      for (int i = 0; i < n; i++) {
        for (int j = i - 1; j <= i + 1; j += 2) {
          if (j < 0 || j >= n) continue;
          if (points[i] > points[j] && share[i] <= share[j]) {   //@ raise
            share[i] = share[j] + 1;                 //@ raise
            raised = true;
          }
        }
      }
    }
    return Arrays.stream(share).sum();               //@ end
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

int fewestTreats(const vector<int>& points) {
  int n = points.size();
  vector<int> share(n, 1);                           //@ begin
  bool raised = true;
  while (raised) {                                   //@ again
    raised = false;
    for (int i = 0; i < n; i++) {
      for (int j = i - 1; j <= i + 1; j += 2) {
        if (j < 0 || j >= n) continue;
        if (points[i] > points[j] && share[i] <= share[j]) {   //@ raise
          share[i] = share[j] + 1;                   //@ raise
          raised = true;
        }
      }
    }
  }
  return accumulate(share.begin(), share.end(), 0);  //@ end
}
`,
      },
    },
    {
      id: 'left-then-right',
      name: 'Once from the left, once from the right',
      time: 'O(n)', space: 'O(n)',
      cost: 'Two walks along the row, and a list with one share for each dog.',
      idea: [
        'The rule has two halves: compare with the dog on the left, and with the one on the right. Take one half at a time. Walking from left to right, a dog with more points than the one before gets one treat more than that one, and any other dog gets 1.',
        'Then walk back from right to left and do the same for the right neighbour. If the share is large enough already, leave it. If not, raise it. A dog on top of a hill ends up with the larger one of the two numbers.',
      ],
      right: 'After the first walk each dog has the least it needs because of its left side, after the second the least because of both. The second walk does not spoil the first: a share is only ever raised, and a dog that is raised above its left neighbour stays above it. If the left neighbour has more points, its turn is still to come, and it looks at the share just raised. That is why the walk has to go back from the right.',
      use: 'The usual answer. It also gives the share of every single dog, not only the total.',
      views: { points: { type: 'row', label: 'points', bars: true, index: false }, share: { type: 'row', label: 'share: treats for each dog', index: false } },
      *steps({ points }) {
        const n = points.length, share = [1]
        const draw = (at, say, vars, tone = {}, look = {}) => ({ at, say, vars, points: { cells: points, tone }, share: { cells: share, tone: look } })
        yield draw('first', 'First only half of the rule: whoever has more points than the dog on the left gets more than it. The first dog has nobody there: 1 treat.', { i: 0 }, { now: [0] }, { good: [0] })
        for (let i = 1; i < n; i++) {
          const up = points[i] > points[i - 1]
          share.push(up ? share[i - 1] + 1 : 1)
          yield draw(up ? 'climb' : 'first', up ? `${points[i]} is more than ${points[i - 1]}, so one treat more than the left neighbour: ${share[i]}.` : `${points[i]} is not more than ${points[i - 1]}. The left side demands nothing, so ${treats(1)}.`, { i }, { now: [i], pair: [i - 1] }, { good: [i], ...(up && { pair: [i - 1] }) })
        }
        if (n > 1) yield draw('back', `The left side is content. Now the other half: compare each dog with the one on the right. Begin at the right end and walk back.`, { i: n - 1 }, { now: [n - 1] }, { kept: range(0, n) })
        for (let i = n - 2; i >= 0; i--) {
          const old = share[i], more = points[i] > points[i + 1]
          if (more) share[i] = Math.max(old, share[i + 1] + 1)
          yield draw(more ? ['back', 'raise'] : 'back', !more ? `${points[i]} is not more than ${points[i + 1]}. The right side demands nothing, ${old} may stay.` : share[i] > old ? `${points[i]} is more than ${points[i + 1]}, so at least ${share[i + 1]} + 1 = ${share[i]} are needed. Raise ${old} to ${share[i]}.` : `${points[i]} is more than ${points[i + 1]} and needs at least ${share[i + 1] + 1}. It has ${old} already, that is enough.`, { i }, { now: [i], pair: [i + 1] }, { kept: range(i + 1, n), ...(more && { pair: [i + 1] }), [share[i] > old ? 'good' : 'now']: [i] })
        }
        yield draw('end', `Both halves hold. ${share.join(' + ')} = ${sumOf(share)}.`, { total: sumOf(share) }, {}, { good: range(0, n) })
        return sumOf(share)
      },
      code: {
        python: `
def fewest_treats(points):
    n = len(points)
    share = [1] * n                                  #@ first
    for i in range(1, n):
        if points[i] > points[i - 1]:                #@ climb
            share[i] = share[i - 1] + 1              #@ climb
    for i in range(n - 2, -1, -1):                   #@ back
        if points[i] > points[i + 1]:                #@ back
            share[i] = max(share[i], share[i + 1] + 1)   #@ raise
    return sum(share)                                #@ end
`,
        js: `
function fewestTreats(points) {
  const n = points.length;
  const share = new Array(n).fill(1);                //@ first
  for (let i = 1; i < n; i++) {
    if (points[i] > points[i - 1]) {                 //@ climb
      share[i] = share[i - 1] + 1;                   //@ climb
    }
  }
  for (let i = n - 2; i >= 0; i--) {                 //@ back
    if (points[i] > points[i + 1]) {                 //@ back
      share[i] = Math.max(share[i], share[i + 1] + 1);   //@ raise
    }
  }
  return share.reduce((a, b) => a + b, 0);           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestTreats(int[] points) {
    int n = points.length;
    int[] share = new int[n];
    Arrays.fill(share, 1);                           //@ first
    for (int i = 1; i < n; i++) {
      if (points[i] > points[i - 1]) {               //@ climb
        share[i] = share[i - 1] + 1;                 //@ climb
      }
    }
    for (int i = n - 2; i >= 0; i--) {               //@ back
      if (points[i] > points[i + 1]) {               //@ back
        share[i] = Math.max(share[i], share[i + 1] + 1);   //@ raise
      }
    }
    return Arrays.stream(share).sum();               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

int fewestTreats(const vector<int>& points) {
  int n = points.size();
  vector<int> share(n, 1);                           //@ first
  for (int i = 1; i < n; i++) {
    if (points[i] > points[i - 1]) {                 //@ climb
      share[i] = share[i - 1] + 1;                   //@ climb
    }
  }
  for (int i = n - 2; i >= 0; i--) {                 //@ back
    if (points[i] > points[i + 1]) {                 //@ back
      share[i] = max(share[i], share[i + 1] + 1);    //@ raise
    }
  }
  return accumulate(share.begin(), share.end(), 0);  //@ end
}
`,
      },
    },
    {
      id: 'count-the-slopes',
      name: 'Count along the slopes, one walk',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk and four numbers. No list of shares is kept.',
      idea: [
        'Seen from the side the points are hills. Uphill the shares are 1, 2, 3 and so on, and `up` is the last of them. Downhill they are the same numbers, read from the foot of the slope. But on the way down you do not know yet how far it is to the foot.',
        'So correct as you go. Each further dog downhill gets 1 treat, and every dog of the slope above it moves up by one. If the slope has `down` dogs by now, that adds `down` treats at once. The dog on the top, with its share `top` from the way up, only joins in when the slope below it gets as long as that.',
      ],
      right: 'Think of the row as cut off after each dog: `total` is always the smallest number for the part seen so far. A further dog uphill, or beside an equal one, changes no earlier share. A further dog downhill pushes up exactly the dogs of this slope, by one each. The top needs one treat more than each of its sides demands, so it moves only when the right side has become the longer one.',
      use: 'When the row is too long to keep, or comes in piece by piece. In all other cases the two walks are easier to read.',
      views: { points: { type: 'row', label: 'points', bars: true, index: false }, share: { type: 'row', label: 'what the shares would be, if the row ended here', index: false } },
      *steps({ points }) {
        const n = points.length, share = [1]
        let total = 1, up = 1, down = 0, top = 1
        const draw = (at, say, tone = {}, look = {}) => ({ at, say, vars: { total, up, down, top }, points: { cells: points, tone }, share: { cells: share, tone: look } })
        yield draw('begin', 'What is the smallest total, if the row ended here? One dog alone gets 1. The shares are only drawn for you: the program keeps four numbers and no list.', { now: [0] }, { good: [0] })
        for (let i = 1; i < n; i++) {
          const a = points[i - 1], b = points[i], old = total
          if (b > a) {
            up++; top = up; down = 0
            total += up
            share.push(up)
            yield draw('climb', `Uphill from ${a} to ${b}: one treat more than the dog before, that is ${up}. ${old} + ${up} = ${total}.`, { now: [i], pair: [i - 1] }, { good: [i] })
          } else if (b === a) {
            up = 1; top = 1; down = 0
            total += 1
            share.push(1)
            yield draw('level', `${b} again. Between equal ones there is no rule, so the count starts afresh with 1. ${old} + 1 = ${total}.`, { now: [i], pair: [i - 1] }, { good: [i] })
          } else {
            down++; up = 1
            const peak = i - down, slope = range(peak + 1, i), lift = down >= top
            total += down + (lift ? 1 : 0)
            for (const k of slope) share[k]++
            if (lift) share[peak]++
            share.push(1)
            yield draw(lift ? ['fall', 'lift'] : 'fall', `Downhill from ${a} to ${b}: 1 for this dog${slope.length ? `, and the ${slope.length === 1 ? 'one' : slope.length} above it on the slope one more` : ''}.${lift ? ` The top has ${top}, and that is no longer enough: one more there too.` : ` The top has ${top}, that is still enough.`} Total ${total}.`, { now: [i], pair: slope, ...(lift && { good: [peak] }) }, { good: [i, ...slope, ...(lift ? [peak] : [])] })
          }
        }
        yield draw('end', `The row is done. The smallest total is ${total}.`, {}, { good: range(0, n) })
        return total
      },
      code: {
        python: `
def fewest_treats(points):
    total = up = top = 1                         #@ begin
    down = 0                                     #@ begin
    for i in range(1, len(points)):
        if points[i] > points[i - 1]:
            up, down = up + 1, 0                 #@ climb
            top = up                             #@ climb
            total += up                          #@ climb
        elif points[i] == points[i - 1]:
            up, down, top = 1, 0, 1              #@ level
            total += 1                           #@ level
        else:
            up, down = 1, down + 1               #@ fall
            total += down                        #@ fall
            if down >= top:                      #@ fall
                total += 1                       #@ lift
    return total                                 #@ end
`,
        js: `
function fewestTreats(points) {
  let total = 1, up = 1, down = 0, top = 1;      //@ begin
  for (let i = 1; i < points.length; i++) {
    if (points[i] > points[i - 1]) {
      up++;                                      //@ climb
      down = 0;
      top = up;                                  //@ climb
      total += up;                               //@ climb
    } else if (points[i] === points[i - 1]) {
      up = 1;                                    //@ level
      down = 0;
      top = 1;                                   //@ level
      total += 1;                                //@ level
    } else {
      up = 1;
      down++;                                    //@ fall
      total += down;                             //@ fall
      if (down >= top) total++;                  //@ fall lift
    }
  }
  return total;                                  //@ end
}
`,
        java: `
class Solution {
  static int fewestTreats(int[] points) {
    int total = 1, up = 1, down = 0, top = 1;    //@ begin
    for (int i = 1; i < points.length; i++) {
      if (points[i] > points[i - 1]) {
        up++;                                    //@ climb
        down = 0;
        top = up;                                //@ climb
        total += up;                             //@ climb
      } else if (points[i] == points[i - 1]) {
        up = 1;                                  //@ level
        down = 0;
        top = 1;                                 //@ level
        total += 1;                              //@ level
      } else {
        up = 1;
        down++;                                  //@ fall
        total += down;                           //@ fall
        if (down >= top) total++;                //@ fall lift
      }
    }
    return total;                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int fewestTreats(const vector<int>& points) {
  int total = 1, up = 1, down = 0, top = 1;      //@ begin
  for (size_t i = 1; i < points.size(); i++) {
    if (points[i] > points[i - 1]) {
      up++;                                      //@ climb
      down = 0;
      top = up;                                  //@ climb
      total += up;                               //@ climb
    } else if (points[i] == points[i - 1]) {
      up = 1;                                    //@ level
      down = 0;
      top = 1;                                   //@ level
      total += 1;                                //@ level
    } else {
      up = 1;
      down++;                                    //@ fall
      total += down;                             //@ fall
      if (down >= top) total++;                  //@ fall lift
    }
  }
  return total;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Looks at the left neighbour only',
      js: `
function fewestTreats(points) {
  let share = 0, total = 0;
  points.forEach((p, i) => { share = i && p > points[i - 1] ? share + 1 : 1; total += share; });
  return total;
}
`,
    },
    {
      name: 'Gives one more for each neighbour with fewer points',
      js: `
function fewestTreats(points) {
  return points.reduce((total, p, i) => total + 1 + (i > 0 && p > points[i - 1]) + (i + 1 < points.length && p > points[i + 1]), 0);
}
`,
    },
    {
      name: 'Gives equal neighbours the same',
      js: `
function fewestTreats(points) {
  const share = points.map(() => 1);
  for (let round = 0; round < 2 * points.length; round++) {
    for (let i = 0; i < points.length; i++) {
      for (const j of [i - 1, i + 1]) {
        if (points[i] > points[j]) share[i] = Math.max(share[i], share[j] + 1);
        if (points[i] === points[j]) share[i] = Math.max(share[i], share[j]);
      }
    }
  }
  return share.reduce((a, b) => a + b, 0);
}
`,
    },
    {
      name: 'Goes by the place among all dogs, not among neighbours',
      js: `
function fewestTreats(points) {
  const ranks = [...new Set(points)].sort((a, b) => a - b);
  return points.reduce((total, p) => total + ranks.indexOf(p) + 1, 0);
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping after the walk from the left', text: 'In a falling row the walk from the left gives 1 to everybody, and the rule is broken at every step. The right neighbours need a walk of their own.', wrong: 'Looks at the left neighbour only', shows: { points: [3, 2, 1] } },
    { title: 'Counting only the two dogs beside', text: 'A dog needs more than its neighbour, and that one may need more than the next. The demand travels down the whole slope, so a look at two neighbours is not enough.', wrong: 'Gives one more for each neighbour with fewer points', shows: { points: [1, 2, 3, 4] } },
    { title: 'Treating equal points as equal shares', text: 'The task only speaks of dogs with more points. In 1, 2, 2 the last dog can do with 1 treat, though the dog beside it gets 2.', wrong: 'Gives equal neighbours the same', shows: { points: [1, 2, 2] } },
    { title: 'Ranking all dogs', text: 'The best dog of the whole row need not get more than all others. Only neighbours are compared: in 1, 8, 3, 6 the dog with 6 points gets 2 treats, as many as the one with 8.', wrong: 'Goes by the place among all dogs, not among neighbours', shows: { points: [1, 8, 3, 6] } },
    { title: 'Overwriting instead of raising', text: 'On the way back a share must not just become that of the right neighbour plus 1. With 1, 2, 3, 1 the top got 3 from the left and would drop to 2, no more than the dog before it. Take the larger one.' },
  ],
  questions: [
    { q: 'Why can the second walk not break what the first one has done?', a: 'It only raises shares. A dog that is raised had enough for its left side before and has more now. The dog on its left may be wronged by the raise, but the walk goes to the left and comes to exactly this dog next.' },
    { q: 'What makes this a greedy solution?', a: 'Each dog gets the smallest share that its neighbours allow at that moment, and it is never lowered again. That can be done without regret because a small share never harms a neighbour: it only makes the demand on them smaller.' },
    { q: 'What if equal neighbours have to get the same?', a: 'Then join equal neighbours to one group first, solve the shorter row, and count each group as often as it has dogs. In that row no two neighbours are equal.' },
    { q: 'What if the dogs stand in a circle?', a: 'Begin at a dog with the fewest points of all. It gets 1 treat for certain, so the circle can be cut open there. Put the same dog at both ends of the row, walk both ways, and count it once.' },
    { q: 'How are the shares linked to the hills?', a: 'The share of a dog is the number of dogs on the longer one of its two falling slopes, itself included. Downhill to the left it is as many as the points fall in a row to that side, and the same to the right. The larger number counts.' },
  ],
}
