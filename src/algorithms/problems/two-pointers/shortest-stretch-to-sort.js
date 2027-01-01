const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const inOrder = (xs) => [...xs].sort((a, b) => a - b)
const PIPES = { type: 'row', label: 'pipes', bars: true }

export default {
  rank: 694,
  title: 'Shortest stretch that needs sorting',
  also: ['shortest unsorted continuous subarray', 'minimum window sort', 'smallest part to sort'],
  level: 'medium',
  sections: ['arrays'],
  tags: ['two pointers', 'sorting'],
  topics: ['arrays', 'sorting'],
  about: 'One run of neighbours may be taken out, sorted and put back. How short can it be so that the whole list is in order?',

  task: [
    'After a cleaning the pipes of an organ stand in a row again. They should rise from left to right, equal ones side by side, but some are in the wrong place. `pipes` holds their lengths from left to right.',
    'You may take out **one** stretch of neighbouring pipes, sort it and put it back into the same places. All other pipes stay where they are, and afterwards the whole row has to be in order.',
    'Return the first and the last place of the shortest stretch for which that works, as `[first, last]`, counted from 0. If the row is already in order, return an empty list.',
  ],
  call: {
    name: 'stretchToSort',
    takes: { pipes: { type: 'int[]', label: 'Lengths of the pipes', min: 1, max: 1000000, least: 1, upTo: 100000, most: 9 } },
    gives: 'int[]',
  },
  examples: [
    { in: { pipes: [2, 4, 7, 9, 12, 5, 8, 10, 13] }, out: [2, 7], why: 'The order breaks only once, from 12 to 5. But the 5 belongs in front of the 7 and the 12 behind the 10, so six pipes have to come out.' },
    { in: { pipes: [3, 6, 9, 7, 2, 8, 10] }, out: [0, 5], why: 'The 2 belongs to the very front, so the stretch begins at place 0. The 9 belongs behind the 8, so it ends at place 5.' },
    { in: { pipes: [4, 4, 6, 5, 5, 8] }, out: [2, 4], why: 'Only the 6 has to move behind the two pipes of 5. The two pipes of 4 may stay side by side.' },
    { in: { pipes: [1, 5, 5, 11] }, out: [], why: 'No pipe is longer than the one after it, so the row is in order.' },
  ],
  limits: [
    { is: '1 to 100,000 pipes', so: 'Holding each pipe against each other one would be 5 billion comparisons. Two walks along the row are enough.' },
    { is: 'Lengths from 1 to 1,000,000, equal ones allowed' },
  ],
  hints: [
    'Sort a copy and lay it below the row. At which places do the two differ, and which of these places can never be left out?',
    'When is a pipe certainly in the wrong place? Think of all pipes before it, not only of its neighbour.',
    'A pipe that has a longer one somewhere before it belongs to the stretch. To notice that, you need one number while you walk. What is the same thought from the other end?',
  ],
  asks: {
    views: { pipes: PIPES },
    *steps({ pipes }) {
      const draw = (say, tone = {}, span, cells = pipes) => ({ say, pipes: { cells, tone, ...(span ? { span: { stretch: span } } : {}) } })
      yield draw('Nine organ pipes. They should rise from left to right, but some stand in the wrong place.')
      yield draw('You may take out one stretch of neighbours, sort it and put it back. All others stay.', { pair: range(3, 6) }, [3, 5])
      yield draw('Sorting the places 3 to 5 does not help enough: now the 7 stands before the 5.', { bad: [2, 3] }, [3, 5], [2, 4, 7, 5, 9, 12, 8, 10, 13])
      yield draw('Sorting everything would work, but it is not the shortest stretch.', { bad: range(0, 9) }, [0, 8], inOrder(pipes))
      yield draw('The places 2 to 7 are enough, and nothing shorter is. Return [2, 7].', { good: range(2, 8) }, [2, 7], inOrder(pipes))
    },
  },
  cases: [
    { name: 'A single pipe', in: { pipes: [6] } },
    { name: 'All of the same length', in: { pipes: [3, 3, 3, 3] } },
    { name: 'The wrong way round', in: { pipes: [9, 7, 4, 2] } },
    { name: 'Two neighbours swapped', in: { pipes: [1, 3, 2, 5, 8] } },
    { name: 'The shortest one comes last', in: { pipes: [2, 5, 8, 6, 1] } },
    { name: 'The longest one comes first', in: { pipes: [9, 3, 7, 4, 8] } },
    { name: 'Two places far apart', in: { pipes: [2, 1, 4, 5, 6, 9, 8] } },
    { name: 'Equal ones at both borders', in: { pipes: [1, 4, 4, 7, 4, 7, 7] } },
    { name: 'One, two and three digits', in: { pipes: [9, 10, 100, 95, 101] } },
    { name: 'Shortest and longest length', in: { pipes: [1000000, 1] } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(1, 9)) {
    const pipes = inOrder(r.ints(n, 1, n > 9 ? 1000000 : r.pick([7, 20])))
    if (r.chance(n > 9 ? 0 : 0.2)) return { pipes: r.shuffle(pipes) }
    const from = r.int(0, Math.floor(n / 2)), to = r.int(from, n)
    return { pipes: [...pipes.slice(0, from), ...r.shuffle(pipes.slice(from, to)), ...pipes.slice(to)] }
  },
  worst: (n) => ({ pipes: range(0, n).map((i) => (i === 3 ? 4 * n : i === n - 3 ? 5 : 3 * i + 1)) }),

  approaches: [
    {
      id: 'wrong-pairs',
      name: 'Hold each pipe against all behind it',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each pipe is compared with every later one. For n pipes these are n · (n − 1) / 2 comparisons.',
      idea: [
        'Two pipes stand the wrong way round if the one in front is longer than the one behind, however many stand between them. Both have to come out, because one of them has to pass the other.',
        'So look for all such pairs. The stretch begins at the first place that belongs to one of them and ends at the last.',
      ],
      right: 'Both pipes of a wrong pair have to lie inside the stretch: if one stayed, the other could not get past it. So no shorter stretch works. And this one does: a pipe in front of it has nothing shorter behind it, a pipe behind it nothing longer before it, so they stand right already.',
      use: 'To understand the task. This is what the quicker ways have to find without looking at every pair.',
      views: { pipes: PIPES },
      *steps({ pipes }) {
        const n = pipes.length
        let first = n, last = -1
        const draw = (at, say, tone, i) => ({ at, say, vars: { first: first < n ? first : '', last: last < 0 ? '' : last }, pipes: { cells: pipes, at: { i }, tone } })
        yield draw('begin', 'Hold each pipe against all pipes behind it. Is one of those shorter?', {}, 0)
        for (let i = 0; i < n; i++) {
          const less = range(i + 1, n).filter((j) => pipes[j] < pipes[i])
          if (less.length) { first = Math.min(first, i); last = Math.max(last, less.at(-1)) }
          const lengths = less.map((j) => pipes[j])
          yield less.length
            ? draw(['look', 'wrong'], `${pipes[i]} is longer than ${lengths.length > 1 ? `${lengths.slice(0, -1).join(', ')} and ${lengths.at(-1)}` : `the ${lengths[0]}`} behind it. ${lengths.length > 1 ? 'All of them' : 'Both'} have to come out, so the stretch covers at least ${first} to ${last}.`, { now: [i], bad: less }, i)
            : draw('look', `${pipes[i]}: ${i === n - 1 ? 'nothing stands behind it' : 'no pipe behind it is shorter'}. Nothing to note.`, { now: [i] }, i)
        }
        const good = last >= 0
        yield { at: 'end', say: good ? `The first pipe of a wrong pair stands at ${first}, the last one at ${last}. The answer is [${first}, ${last}].` : 'There is no wrong pair, so the row is in order. Return an empty list.', vars: { first: good ? first : '', last: good ? last : '' }, pipes: { cells: pipes, tone: good ? { good: range(first, last + 1) } : {}, ...(good ? { span: { stretch: [first, last] } } : {}) } }
        return good ? [first, last] : []
      },
      code: {
        python: `
def stretch_to_sort(pipes):
    n = len(pipes)
    first, last = n, -1                     #@ begin
    for i in range(n):
        for j in range(i + 1, n):
            if pipes[i] > pipes[j]:         #@ look
                first = min(first, i)       #@ wrong
                last = max(last, j)         #@ wrong
    return [first, last] if last >= 0 else []   #@ end
`,
        js: `
function stretchToSort(pipes) {
  const n = pipes.length;
  let first = n, last = -1;                 //@ begin
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (pipes[i] > pipes[j]) {            //@ look
        if (i < first) first = i;           //@ wrong
        if (j > last) last = j;             //@ wrong
      }
    }
  }
  return last >= 0 ? [first, last] : [];    //@ end
}
`,
        java: `
class Solution {
  static int[] stretchToSort(int[] pipes) {
    int n = pipes.length;
    int first = n, last = -1;               //@ begin
    for (int i = 0; i < n; i++) {
      for (int j = i + 1; j < n; j++) {
        if (pipes[i] > pipes[j]) {          //@ look
          first = Math.min(first, i);       //@ wrong
          last = Math.max(last, j);         //@ wrong
        }
      }
    }
    return last >= 0 ? new int[]{first, last} : new int[0];   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> stretchToSort(const vector<int>& pipes) {
  int n = pipes.size();
  int first = n, last = -1;                 //@ begin
  for (int i = 0; i < n; i++) {
    for (int j = i + 1; j < n; j++) {
      if (pipes[i] > pipes[j]) {            //@ look
        first = min(first, i);              //@ wrong
        last = max(last, j);                //@ wrong
      }
    }
  }
  if (last < 0) return {};                  //@ end
  return {first, last};                     //@ end
}
`,
      },
    },
    {
      id: 'sorted-copy',
      name: 'Lay a sorted copy below the row',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting the copy takes nearly all the time. Finding the first and the last difference is one walk. The copy takes n places.',
      idea: [
        'Sort a copy of the row. It shows which length has to stand at each place in the end.',
        'Where the row and the copy agree at the front, nothing has to be done, and the same goes for the back. The stretch reaches from the first place where they differ to the last one.',
      ],
      right: 'After the repair the row looks exactly like the copy. A place where the two differ has to change, so it has to lie inside the stretch, and the stretch cannot be shorter. All places outside agree already. So the stretch holds just the lengths that the copy wants there, and sorting it gives the copy.',
      use: 'When a few lines of code matter more than speed. It is also the best test for the quicker way.',
      views: { pipes: { type: 'row', label: 'pipes' }, copy: { type: 'row', label: 'sorted copy' } },
      *steps({ pipes }) {
        const s = inOrder(pipes), n = s.length
        let first = 0, last = n - 1
        const draw = (at, say, i, name, tone) => ({ at, say, vars: { first, last }, pipes: { cells: pipes, at: { [name]: i }, tone }, copy: { cells: s, tone } })
        yield { at: 'sort', say: 'Sort a copy and lay it below. It shows how the row has to look in the end.', vars: {}, pipes: { cells: pipes }, copy: { cells: s } }
        while (first < n && pipes[first] === s[first]) {
          yield draw('front', `Place ${first}: both have ${s[first]}. This pipe may stay.`, first, 'first', { kept: range(0, first), now: [first] })
          first++
        }
        if (first === n) {
          yield { at: 'none', say: 'The row and the copy agree everywhere, so nothing has to be sorted. Return an empty list.', vars: { first }, pipes: { cells: pipes, tone: { kept: range(0, n) } }, copy: { cells: s, tone: { kept: range(0, n) } } }
          return []
        }
        yield draw('front', `Place ${first}: here stands ${pipes[first]}, but ${s[first]} belongs here. The stretch begins at ${first}.`, first, 'first', { kept: range(0, first), bad: [first] })
        while (pipes[last] === s[last]) {
          yield draw('back', `Now from the back. Place ${last}: both have ${s[last]}. This pipe may stay.`, last, 'last', { kept: [...range(0, first), ...range(last + 1, n)], bad: [first], now: [last] })
          last--
        }
        yield draw('back', `Place ${last}: here stands ${pipes[last]}, but ${s[last]} belongs here. The stretch ends at ${last}.`, last, 'last', { kept: [...range(0, first), ...range(last + 1, n)], bad: [first, last] })
        const tone = { kept: [...range(0, first), ...range(last + 1, n)], good: range(first, last + 1) }
        yield { at: 'end', say: `Everything outside agrees, so the answer is [${first}, ${last}].`, vars: { first, last }, pipes: { cells: pipes, tone }, copy: { cells: s, tone } }
        return [first, last]
      },
      code: {
        python: `
def stretch_to_sort(pipes):
    s = sorted(pipes)                                   #@ sort
    first, last = 0, len(pipes) - 1
    while first < len(s) and pipes[first] == s[first]:  #@ front
        first += 1
    if first == len(s):
        return []                                       #@ none
    while pipes[last] == s[last]:                       #@ back
        last -= 1
    return [first, last]                                #@ end
`,
        js: `
function stretchToSort(pipes) {
  const s = [...pipes].sort((a, b) => a - b);           //@ sort
  let first = 0, last = s.length - 1;
  while (first < s.length && pipes[first] === s[first]) {   //@ front
    first++;
  }
  if (first === s.length) return [];                    //@ none
  while (pipes[last] === s[last]) {                     //@ back
    last--;
  }
  return [first, last];                                 //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] stretchToSort(int[] pipes) {
    int[] s = pipes.clone();
    Arrays.sort(s);                                     //@ sort
    int first = 0, last = s.length - 1;
    while (first < s.length && pipes[first] == s[first]) {   //@ front
      first++;
    }
    if (first == s.length) return new int[0];           //@ none
    while (pipes[last] == s[last]) {                    //@ back
      last--;
    }
    return new int[]{first, last};                      //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> stretchToSort(const vector<int>& pipes) {
  vector<int> s = pipes;
  sort(s.begin(), s.end());                             //@ sort
  int n = s.size(), first = 0, last = n - 1;
  while (first < n && pipes[first] == s[first]) {       //@ front
    first++;
  }
  if (first == n) return {};                            //@ none
  while (pipes[last] == s[last]) {                      //@ back
    last--;
  }
  return {first, last};                                 //@ end
}
`,
      },
    },
    {
      id: 'two-walks',
      name: 'Remember the longest, then the shortest',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk to the right and one to the left, n steps each. All that is stored are two lengths and two places.',
      idea: [
        'Walk from the left and remember the `longest` pipe so far. A pipe that is shorter than it stands wrong, because a longer one stands somewhere before it. The last pipe of this kind is the end of the stretch.',
        'Then walk from the right and remember the `shortest` pipe so far. A pipe that is longer than it has a shorter one behind it. The last pipe of this kind on this walk is the beginning of the stretch.',
        'So the border is not where the order breaks. It is where the shortest pipe of the mess belongs, and that may be far to the left of the break.',
      ],
      right: 'A pipe belongs to a wrong pair with something before it exactly if the longest one before it is longer. So one comparison with `longest` stands for a comparison with all of them, and the last such pipe is the last one of all wrong pairs. The walk from the right finds the first one in the same way. If no pipe is ever shorter than `longest`, there is no wrong pair at all.',
      use: 'The way to go: no copy, no sorting, and the row stays as it is.',
      views: { pipes: PIPES },
      *steps({ pipes }) {
        const n = pipes.length
        let longest = 0, at = 0, last = -1
        yield { at: 'begin', say: 'Walk from the left and remember the longest pipe so far. Which pipe has a longer one before it?', vars: { longest: pipes[0], last: '' }, pipes: { cells: pipes, at: { i: 0 }, tone: { kept: [0] } } }
        const short = []
        for (let i = 0; i < n; i++) {
          const wrong = pipes[i] < longest
          if (wrong) { last = i; short.push(i) } else { longest = pipes[i]; at = i }
          yield { at: wrong ? 'less' : 'higher', say: wrong ? `${pipes[i]} is shorter than the ${longest} at place ${at}, so it has to come out. The stretch reaches at least to ${i}.` : `${pipes[i]} is ${i ? 'not shorter than anything before it. It' : 'the first pipe, so it'} is the longest so far.`, vars: { longest, last: last < 0 ? '' : last }, pipes: { cells: pipes, at: { i }, tone: wrong ? { bad: short.slice(0, -1), kept: [at], now: [i] } : { bad: short, now: [i] } } }
        }
        if (last < 0) {
          yield { at: 'none', say: 'No pipe has a longer one before it. The row is in order, so return an empty list.', vars: { longest }, pipes: { cells: pipes } }
          return []
        }
        let shortest = pipes[n - 1], low = n - 1, first = n - 1
        const long = []
        yield { at: 'turn', say: `The stretch ends at ${last}. Now the same from the right: remember the shortest pipe so far.`, vars: { last, shortest, first: '' }, pipes: { cells: pipes, at: { last }, tone: { pair: [last], kept: [low] } } }
        for (let i = n - 1; i >= 0; i--) {
          const wrong = pipes[i] > shortest
          if (wrong) { first = i; long.push(i) } else { shortest = pipes[i]; low = i }
          yield { at: wrong ? 'more' : 'lower', say: wrong ? `${pipes[i]} is longer than the ${shortest} at place ${low}, so it has to come out. The stretch begins at ${i} or earlier.` : `${pipes[i]} is ${i < n - 1 ? 'not longer than anything behind it. It' : 'the last pipe, so it'} is the shortest so far.`, vars: { last, shortest, first: long.length ? first : '' }, pipes: { cells: pipes, at: { i, last }, tone: wrong ? { bad: long.slice(0, -1), kept: [low], now: [i] } : { bad: long, now: [i] } } }
        }
        yield { at: 'end', say: `The answer is [${first}, ${last}]. ${first ? `The shortest pipe in there belongs to place ${first}.` : 'It begins at the very front.'}`, vars: { last, first }, pipes: { cells: pipes, tone: { good: range(first, last + 1) }, span: { stretch: [first, last] } } }
        return [first, last]
      },
      code: {
        python: `
def stretch_to_sort(pipes):
    longest, last = pipes[0], -1             #@ begin
    for i in range(len(pipes)):
        if pipes[i] < longest:
            last = i                         #@ less
        else:
            longest = pipes[i]               #@ higher
    if last < 0:
        return []                            #@ none
    shortest, first = pipes[-1], last        #@ turn
    for i in range(len(pipes) - 1, -1, -1):
        if pipes[i] > shortest:
            first = i                        #@ more
        else:
            shortest = pipes[i]              #@ lower
    return [first, last]                     #@ end
`,
        js: `
function stretchToSort(pipes) {
  const n = pipes.length;
  let longest = pipes[0], last = -1;         //@ begin
  for (let i = 0; i < n; i++) {
    if (pipes[i] < longest) last = i;        //@ less
    else longest = pipes[i];                 //@ higher
  }
  if (last < 0) return [];                   //@ none
  let shortest = pipes[n - 1], first = last; //@ turn
  for (let i = n - 1; i >= 0; i--) {
    if (pipes[i] > shortest) first = i;      //@ more
    else shortest = pipes[i];                //@ lower
  }
  return [first, last];                      //@ end
}
`,
        java: `
class Solution {
  static int[] stretchToSort(int[] pipes) {
    int n = pipes.length;
    int longest = pipes[0], last = -1;           //@ begin
    for (int i = 0; i < n; i++) {
      if (pipes[i] < longest) last = i;          //@ less
      else longest = pipes[i];                   //@ higher
    }
    if (last < 0) return new int[0];             //@ none
    int shortest = pipes[n - 1], first = last;   //@ turn
    for (int i = n - 1; i >= 0; i--) {
      if (pipes[i] > shortest) first = i;        //@ more
      else shortest = pipes[i];                  //@ lower
    }
    return new int[]{first, last};               //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> stretchToSort(const vector<int>& pipes) {
  int n = pipes.size();
  int longest = pipes[0], last = -1;             //@ begin
  for (int i = 0; i < n; i++) {
    if (pipes[i] < longest) last = i;            //@ less
    else longest = pipes[i];                     //@ higher
  }
  if (last < 0) return {};                       //@ none
  int shortest = pipes[n - 1], first = last;     //@ turn
  for (int i = n - 1; i >= 0; i--) {
    if (pipes[i] > shortest) first = i;          //@ more
    else shortest = pipes[i];                    //@ lower
  }
  return {first, last};                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the places where the order breaks',
      js: `
function stretchToSort(pipes) {
  let first = -1, last = -1;
  for (let i = 0; i + 1 < pipes.length; i++) {
    if (pipes[i] > pipes[i + 1]) {
      if (first < 0) first = i;
      last = i + 1;
    }
  }
  return first < 0 ? [] : [first, last];
}
`,
    },
    {
      name: 'Places only the two pipes at the breaks',
      js: `
function stretchToSort(pipes) {
  const n = pipes.length;
  let a = 0, b = n - 1;
  while (a + 1 < n && pipes[a] <= pipes[a + 1]) a++;
  if (a === n - 1) return [];
  while (pipes[b - 1] <= pipes[b]) b--;
  const low = pipes[a + 1], high = pipes[b - 1];
  let first = 0, last = n - 1;
  while (pipes[first] <= low) first++;
  while (pipes[last] >= high) last--;
  return [first, last];
}
`,
    },
    {
      name: 'Moves pipes of equal length as well',
      js: `
function stretchToSort(pipes) {
  const n = pipes.length;
  let longest = 0, shortest = Infinity, first = -1, last = -1;
  for (let i = 0; i < n; i++) { if (pipes[i] <= longest) last = i; else longest = pipes[i]; }
  for (let i = n - 1; i >= 0; i--) { if (pipes[i] >= shortest) first = i; else shortest = pipes[i]; }
  return last < 0 ? [] : [first, last];
}
`,
    },
    {
      name: 'Gives one place for a row that is in order',
      js: `
function stretchToSort(pipes) {
  const s = [...pipes].sort((a, b) => a - b);
  let first = 0, last = pipes.length - 1;
  while (first < last && pipes[first] === s[first]) first++;
  while (last > first && pipes[last] === s[last]) last--;
  return [first, last];
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping where the order breaks', text: 'A step down shows only that something is wrong. The pipe behind it may belong much further to the front, and then everything longer than it has to come out as well.', wrong: 'Takes the places where the order breaks', shows: { pipes: [3, 5, 8, 1] } },
    { title: 'Placing the first short pipe only', text: 'It is right to ask where the short pipe belongs. But a still shorter one may follow later. The shortest and the longest of the whole mess count, not the two that stand at the breaks.', wrong: 'Places only the two pipes at the breaks', shows: { pipes: [3, 6, 9, 7, 2] } },
    { title: 'Moving equal pipes', text: 'Pipes of the same length may stand side by side in any order. With `<=` instead of `<` they count as wrong, and the stretch gets too long.', wrong: 'Moves pipes of equal length as well', shows: { pipes: [4, 4, 7, 5] } },
    { title: 'Forgetting the row that is in order', text: 'If nothing is wrong, the search for the first difference runs through to the end. That case needs an answer of its own, here the empty list.', wrong: 'Gives one place for a row that is in order', shows: { pipes: [2, 6, 9] } },
  ],
  questions: [
    { q: 'Why is comparing neighbours not enough?', a: 'Two pipes can stand the wrong way round with many others between them. In 2, 4, 7, 9, 12, 5 only the 12 and the 5 are neighbours in the wrong order, but the 7 and the 9 are too long to stand before the 5 as well.' },
    { q: 'Why can the stretch not be shorter?', a: 'At its first place stands a pipe with a shorter one behind it, at its last place a pipe with a longer one before it. If one of the two stayed outside, it would still be on the wrong side of the other one.' },
    { q: 'Can both walks be done in one loop?', a: 'Yes. While `i` goes up from the left, look at place `n - 1 - i` for the walk from the right. It is the same work, and the two walks do not touch each other.' },
    { q: 'How do I get the number of pipes in the stretch?', a: 'It is `last - first + 1`, and 0 for a row that is in order. The two places say more, because you also know where to begin.' },
  ],
  related: ['three-simple-ways-to-sort', 'rain-that-stays-between-the-bars', 'sort-three-kinds-in-one-walk', 'next-larger-value-to-the-right'],
}
