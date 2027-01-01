const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const add = (xs) => xs.reduce((a, b) => a + b, 0)
const sum = (xs) => (xs.length > 1 ? `${xs.join(' + ')} = ${add(xs)}` : `${add(xs)}`)
const rises = (xs) => xs.every((x, i) => !i || x > xs[i - 1])

// Two rising lists with n numbers each, in steps of up to `far`. Some numbers are in both.
function paths(r, n, m, far) {
  const red = [], blue = []
  let field = 0
  while (red.length < n || blue.length < m) {
    field += r.int(1, far)
    const both = r.chance(0.3), first = both || r.chance(0.5)
    if (first && red.length < n) red.push(field)
    if ((both || !first) && blue.length < m) blue.push(field)
  }
  return { red, blue }
}

export default {
  rank: 3008,
  title: 'Best way along two sorted lists',
  also: ['get the maximum score', 'maximum path sum in two arrays', 'maximum sum path across two sorted arrays'],
  level: 'medium',
  sections: ['greedy', 'dp-sequences'],
  parts: { 'two-pointers': 'side-by-side' },
  tags: ['two pointers', 'dynamic programming', 'greedy'],
  topics: ['arrays'],
  about: 'Two rising lists cross at their common values. Change lists there as you like and collect the largest sum.',

  task: [
    'In a board game two paths lead from the start to the goal, a red one and a blue one. The fields have numbers, and along each path the numbers rise. `red` and `blue` list them.',
    'Where the paths cross they share a field, so its number is in both lists. You begin on either path, and on a shared field you may change to the other one. You walk to the end of the path you are on.',
    'You collect the number of every field you step on, a shared field only once. Return the most you can collect.',
  ],
  call: {
    name: 'mostPoints',
    takes: {
      red: { type: 'int[]', label: 'Red path', min: 1, max: 1000000000, least: 1, upTo: 200000, most: 7 },
      blue: { type: 'int[]', label: 'Blue path', min: 1, max: 1000000000, least: 1, upTo: 200000, most: 7 },
    },
    gives: 'long',
    valid({ red, blue }) {
      if (!rises(red)) return 'Red path: every number has to be larger than the one before it.'
      if (!rises(blue)) return 'Blue path: every number has to be larger than the one before it.'
    },
  },
  examples: [
    { in: { red: [2, 5, 8, 14, 20], blue: [3, 8, 9, 10, 20, 21] }, out: 75, why: 'Begin on red with 2 and 5, change on field 8 and stay on blue: 2 + 5 + 8 + 9 + 10 + 20 + 21 = 75. Red alone gives 49, blue alone 71.' },
    { in: { red: [1, 5, 9], blue: [4, 12] }, out: 16, why: 'The paths never meet. So it is one or the other: 15 on red or 16 on blue.' },
    { in: { red: [7], blue: [7] }, out: 7, why: 'Both paths are one and the same field, and it counts once.' },
  ],
  limits: [
    { is: '1 to 200,000 fields on each path', so: 'Searching the whole blue path for every red field takes 40 billion comparisons.' },
    { is: 'Each number between 1 and 1,000,000,000', so: 'Three large fields are more than an `int` can hold. Take `long` in Java and `long long` in C++.' },
  ],
  hints: [
    'Mark the shared fields. What do you have to decide between two of them, and does that decision change anything later?',
    'Every way steps on every shared field, whichever path it comes on. So the fields between two of them are a choice of their own, and you know which one is better.',
    'Walk along both paths at once, always with the smaller number first. Then you notice by yourself when both stand on the same field.',
  ],
  asks: {
    views: { red: { type: 'row', label: 'red', index: false }, blue: { type: 'row', label: 'blue', index: false } },
    *steps({ red, blue }) {
      const draw = (say, a = {}, b = {}) => ({ say, red: { cells: red, tone: a }, blue: { cells: blue, tone: b } })
      yield draw('Two paths with numbered fields. On each of them the numbers rise.')
      yield draw('8 and 20 are on both paths. These are the fields where they cross.', { pair: [2, 4] }, { pair: [1, 4] })
      yield draw('From 14 to 9 you cannot change, and not from 14 to 10. Only a shared field joins the paths.', { bad: [3] }, { bad: [2, 3] })
      yield draw('Walking only on blue gives 3 + 8 + 9 + 10 + 20 + 21 = 71.', {}, { now: range(0, 6) })
      yield draw('Beginning on red and changing on 8 gives 75. The 8 and the 20 count once.', { good: [0, 1, 2] }, { good: range(1, 6) })
      yield draw('No way collects more. Return the sum, 75.', { good: [0, 1, 2] }, { good: range(1, 6) })
    },
  },
  hidden: [
    { name: 'The largest field, shared', in: { red: [1000000000], blue: [1000000000] }, breaks: 'Adding the shared field on both paths. That gives 2,000,000,000 in place of half as much.', catches: ['Counts a shared field twice'] },
    { name: 'Paths that never meet', in: { red: [4, 6, 7], blue: [1, 5, 12] }, breaks: 'Stopping as soon as one path has no more fields. Red ends first, and the 12 on blue decides.', catches: ['Stops when one path has ended'] },
    { name: 'A small field first', in: { red: [5, 9], blue: [5, 6, 7, 8] }, breaks: 'Changing to where the next number is larger. 9 beats 6, but 6, 7 and 8 together beat 9.', catches: ['Follows the larger next number'] },
    { name: 'Red first, then blue', in: { red: [1, 9, 10, 11], blue: [2, 3, 10, 40, 41] }, breaks: 'Taking the better one of the two paths as a whole. The best way needs the beginning of red and the end of blue.', catches: ['Takes one path as a whole'] },
    { name: 'One path is a single field', in: { red: [3], blue: [1, 2, 3, 4, 5, 6] }, breaks: 'Forgetting the fields behind the last crossing. Three of them lie only on blue.', catches: ['Stops when one path has ended'] },
    { name: 'Crossings side by side', in: { red: [1, 2, 3, 4], blue: [2, 3, 4, 5] }, breaks: 'Taking a shared field along into the next part. Here three crossings follow each other with nothing between them.', catches: ['Counts a shared field twice'] },
    { name: 'More than 32 bits', in: { red: [999999998, 999999999, 1000000000], blue: [1, 999999999] }, breaks: 'Adding up in an int. The sum is 2,999,999,997, and 32 bits end at 2,147,483,647.', catches: ['Adds up in 32 bits'] },
    { name: 'Largest size, never a crossing', size: 200000, make: 'worst', breaks: 'Looking for each red field on the blue path from its beginning. None is there, so all 40 billion comparisons are made.', catches: ['part-by-part', 'Adds up in 32 bits'] },
    { name: 'Largest size, one path twice', size: 200000, make: (r, n) => { const red = range(0, n).map((i) => 1000000000 - 7 * (n - 1 - i)); return { red, blue: [...red] } }, want: ({ red }) => add(red), breaks: 'Trying both ways at each crossing. Here all 200,000 fields are crossings, and the number of ways doubles at each.', catches: ['part-by-part', 'Counts a shared field twice', 'Adds up in 32 bits'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Any choice that looks only one field ahead. Here tens of thousands of crossings follow each other, each with its own decision.', catches: ['part-by-part', 'Follows the larger next number', 'Takes one path as a whole', 'Adds up in 32 bits'] },
  ],
  random: (r, n = 0) => (n ? paths(r, n, n, 5000) : paths(r, r.int(1, 6), r.int(1, 6), 3)),
  worst: (n) => ({ red: range(0, n).map((i) => 2 * i + 1), blue: range(0, n).map((i) => 2 * i + 2) }),

  approaches: [
    {
      id: 'part-by-part',
      name: 'Cut both paths at the crossings',
      time: 'O(n · m)', space: 'O(1)',
      cost: 'For each of the n red fields the blue path is searched from its beginning, up to m comparisons. Adding up the parts costs only n + m.',
      growth: false,
      idea: [
        'Between two crossings there is nothing to decide but one thing: red or blue. The fields in front and behind are the same either way, so the larger sum of the two is right.',
        'Go along red and search for each field on blue. If it is not there, it belongs to the red part that is being added up. If it is there, a part ends: add up the blue fields of this part, take the larger sum, and add the shared field once.',
        'Behind the last crossing one more part follows.',
      ],
      right: 'Because the numbers rise, both paths meet the shared fields in the same order, so every way passes through all of them. Between two of them it lies on red or on blue as a whole. The choices do not depend on each other, and the best total is the sum of the best parts.',
      use: 'For short paths, or to see what there is to decide. The search is what makes it slow.',
      views: { red: { type: 'row', label: 'red' }, blue: { type: 'row', label: 'blue' } },
      *steps({ red, blue }) {
        let total = 0, redPart = 0, after = 0, begin = 0
        const done = (i) => range(0, i)
        yield { at: 'begin', say: 'Go along red and ask for each field whether blue has it too.', vars: { total, redPart }, red: { cells: red }, blue: { cells: blue } }
        for (let i = 0; i < red.length; i++) {
          const j = blue.indexOf(red[i])
          if (j < 0) {
            redPart += red[i]
            yield { at: ['search', 'red'], say: `${red[i]} is not on blue. It belongs to the red part, which has ${redPart} now.`, vars: { total, redPart }, red: { cells: red, tone: { kept: done(begin), pair: range(begin, i + 1) } }, blue: { cells: blue, tone: { kept: done(after) } } }
            continue
          }
          const part = blue.slice(after, j), bluePart = add(part), best = Math.max(redPart, bluePart), onRed = redPart >= bluePart
          total += best + red[i]
          yield { at: ['search', 'cross'], say: `${red[i]} is a crossing. ${i > begin || part.length ? `In front of it red has ${redPart} and blue has ${sum(part)}. Take ${best} and the ${red[i]} once: ${total}.` : `Nothing lies between it and the one before. Add it once: ${total}.`}`, vars: { total, redPart, bluePart }, red: { cells: red, tone: { kept: done(begin), [onRed ? 'good' : 'gone']: range(begin, i), now: [i] } }, blue: { cells: blue, tone: { kept: done(after), [onRed ? 'gone' : 'good']: range(after, j), now: [j] } } }
          redPart = 0
          after = j + 1
          begin = i + 1
        }
        const rest = blue.slice(after), bluePart = add(rest), onRed = redPart >= bluePart, best = Math.max(redPart, bluePart)
        yield { at: 'end', say: begin === red.length && !rest.length ? `Nothing comes behind the last crossing. The answer is ${total}.` : `${begin ? 'Behind the last crossing' : 'There is no crossing at all.'} ${begin ? 'red' : 'Red'} has ${redPart} and blue has ${sum(rest)}. ${total ? `${total} + ${best} = ${total + best}.` : `The answer is ${best}.`}`, vars: { total, redPart, bluePart }, red: { cells: red, tone: { kept: done(begin), [onRed ? 'good' : 'gone']: range(begin, red.length) } }, blue: { cells: blue, tone: { kept: done(after), [onRed ? 'gone' : 'good']: range(after, blue.length) } } }
        return total + best
      },
      code: {
        python: `
def most_points(red, blue):
    total = red_part = after = 0                       #@ begin
    for field in red:
        j = 0                                          #@ search
        while j < len(blue) and blue[j] != field:      #@ search
            j += 1                                     #@ search
        if j == len(blue):
            red_part += field                          #@ red
        else:
            blue_part = sum(blue[after:j])             #@ cross
            total += max(red_part, blue_part) + field  #@ cross
            red_part, after = 0, j + 1                 #@ cross
    return total + max(red_part, sum(blue[after:]))    #@ end
`,
        js: `
function mostPoints(red, blue) {
  let total = 0, redPart = 0, after = 0;                        //@ begin
  for (const field of red) {
    let j = 0;                                                  //@ search
    while (j < blue.length && blue[j] !== field) j++;           //@ search
    if (j === blue.length) {
      redPart += field;                                         //@ red
    } else {
      const bluePart = sum(blue, after, j);                     //@ cross
      total += Math.max(redPart, bluePart) + field;             //@ cross
      redPart = 0;                                              //@ cross
      after = j + 1;                                            //@ cross
    }
  }
  return total + Math.max(redPart, sum(blue, after, blue.length));  //@ end
}

function sum(path, start, end) {
  let all = 0;
  for (let i = start; i < end; i++) all += path[i];
  return all;
}
`,
        java: `
class Solution {
  static long mostPoints(int[] red, int[] blue) {
    long total = 0, redPart = 0;                                //@ begin
    int after = 0;                                              //@ begin
    for (int field : red) {
      int j = 0;                                                //@ search
      while (j < blue.length && blue[j] != field) j++;          //@ search
      if (j == blue.length) {
        redPart += field;                                       //@ red
      } else {
        long bluePart = sum(blue, after, j);                    //@ cross
        total += Math.max(redPart, bluePart) + field;           //@ cross
        redPart = 0;                                            //@ cross
        after = j + 1;                                          //@ cross
      }
    }
    return total + Math.max(redPart, sum(blue, after, blue.length));  //@ end
  }

  static long sum(int[] path, int start, int end) {
    long all = 0;
    for (int i = start; i < end; i++) all += path[i];
    return all;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long sumOf(const vector<int>& path, int start, int end) {
  long long all = 0;
  for (int i = start; i < end; i++) all += path[i];
  return all;
}

long long mostPoints(const vector<int>& red, const vector<int>& blue) {
  const int m = blue.size();
  long long total = 0, redPart = 0;                       //@ begin
  int after = 0;                                          //@ begin
  for (int field : red) {
    int j = 0;                                            //@ search
    while (j < m && blue[j] != field) j++;                //@ search
    if (j == m) {
      redPart += field;                                   //@ red
    } else {
      long long bluePart = sumOf(blue, after, j);         //@ cross
      total += max(redPart, bluePart) + field;            //@ cross
      redPart = 0;                                        //@ cross
      after = j + 1;                                      //@ cross
    }
  }
  return total + max(redPart, sumOf(blue, after, m));     //@ end
}
`,
      },
    },
    {
      id: 'both-at-once',
      name: 'Walk both paths with two totals',
      time: 'O(n + m)', space: 'O(1)',
      cost: 'Each step leaves one field behind, on red, on blue or on both. So there are at most n + m steps, 400,000 here, and only two totals to remember.',
      growth: false,
      idea: [
        'Remember two numbers: the most you can have when you stand on red, and the same for blue. A field on one path only is added to the total of that path.',
        'Walk on both paths together and always step on the smaller number next. Then no crossing can be missed: both pointers come to a shared field at the same time.',
        'There the paths touch, so it does not matter on which one you came. Both totals become the larger one, plus the shared field. At the end the larger total is the answer.',
      ],
      right: 'Each total is the best way to its field. This stays true on a field of one path, because there is only one way to come there. On a crossing you can come from both sides, and the larger total wins. A pointer that stands on the larger number waits, so the other one cannot pass a shared field alone.',
      use: 'The usual choice. It reads each field once and also works when the paths come in piece by piece.',
      views: { red: { type: 'row', label: 'red' }, blue: { type: 'row', label: 'blue' }, totals: { type: 'map', label: 'most you can have by now' } },
      *steps({ red, blue }) {
        const n = red.length, m = blue.length
        let i = 0, j = 0, onRed = 0, onBlue = 0
        const draw = (at, say, a = {}, b = {}, tone = {}) => ({ at, say, vars: { i, j }, red: { cells: red, at: i < n ? { i } : {}, tone: { kept: range(0, i), ...a } }, blue: { cells: blue, at: j < m ? { j } : {}, tone: { kept: range(0, j), ...b } }, totals: { pairs: [['on red', onRed], ['on blue', onBlue]], tone } })
        yield draw('begin', 'One pointer on each path, and two totals: the most you can have when you stand on red or on blue.')
        while (i < n || j < m) {
          if (j === m || (i < n && red[i] < blue[j])) {
            const x = red[i], why = j === m ? 'Blue has no more fields.' : `${x} is smaller than ${blue[j]}, so red goes.`
            onRed += x
            i++
            yield draw('red', `${why} Red has ${onRed - x ? `${onRed - x} + ${x} = ` : ''}${onRed}.`, { kept: range(0, i - 1), now: [i - 1] }, {}, { now: ['on red'] })
          } else if (i === n || blue[j] < red[i]) {
            const x = blue[j], why = i === n ? 'Red has no more fields.' : `${x} is smaller than ${red[i]}, so blue goes.`
            onBlue += x
            j++
            yield draw('blue', `${why} Blue has ${onBlue - x ? `${onBlue - x} + ${x} = ` : ''}${onBlue}.`, {}, { kept: range(0, j - 1), now: [j - 1] }, { now: ['on blue'] })
          } else {
            const x = red[i], more = Math.max(onRed, onBlue), say = onRed === onBlue ? `Both totals are ${more}` : `${onRed > onBlue ? 'Red' : 'Blue'} comes with more, ${more} against ${Math.min(onRed, onBlue)}`
            onRed = onBlue = more + x
            i++
            j++
            yield draw('cross', `Both stand on ${x}, here you may change. ${say}. So both go on with ${more} + ${x} = ${onRed}.`, { kept: range(0, i - 1), good: [i - 1] }, { kept: range(0, j - 1), good: [j - 1] }, { good: ['on red', 'on blue'] })
          }
        }
        const best = Math.max(onRed, onBlue)
        yield draw('end', onRed === onBlue ? `Both paths are through with the same total, ${best}.` : `Both paths are through. ${onRed > onBlue ? 'Red' : 'Blue'} has more: ${best}.`, {}, {}, { good: onRed === onBlue ? ['on red', 'on blue'] : [onRed > onBlue ? 'on red' : 'on blue'] })
        return best
      },
      code: {
        python: `
def most_points(red, blue):
    i = j = on_red = on_blue = 0                        #@ begin
    while i < len(red) or j < len(blue):
        if j == len(blue) or (i < len(red) and red[i] < blue[j]):
            on_red += red[i]                            #@ red
            i += 1                                      #@ red
        elif i == len(red) or blue[j] < red[i]:
            on_blue += blue[j]                          #@ blue
            j += 1                                      #@ blue
        else:
            on_red = on_blue = max(on_red, on_blue) + red[i]  #@ cross
            i += 1                                      #@ cross
            j += 1                                      #@ cross
    return max(on_red, on_blue)                         #@ end
`,
        js: `
function mostPoints(red, blue) {
  let i = 0, j = 0, onRed = 0, onBlue = 0;              //@ begin
  while (i < red.length || j < blue.length) {
    if (j === blue.length || (i < red.length && red[i] < blue[j])) {
      onRed += red[i];                                  //@ red
      i++;                                              //@ red
    } else if (i === red.length || blue[j] < red[i]) {
      onBlue += blue[j];                                //@ blue
      j++;                                              //@ blue
    } else {
      onRed = Math.max(onRed, onBlue) + red[i];         //@ cross
      onBlue = onRed;                                   //@ cross
      i++;                                              //@ cross
      j++;                                              //@ cross
    }
  }
  return Math.max(onRed, onBlue);                       //@ end
}
`,
        java: `
class Solution {
  static long mostPoints(int[] red, int[] blue) {
    int i = 0, j = 0;                                     //@ begin
    long onRed = 0, onBlue = 0;                           //@ begin
    while (i < red.length || j < blue.length) {
      if (j == blue.length || (i < red.length && red[i] < blue[j])) {
        onRed += red[i];                                  //@ red
        i++;                                              //@ red
      } else if (i == red.length || blue[j] < red[i]) {
        onBlue += blue[j];                                //@ blue
        j++;                                              //@ blue
      } else {
        onRed = Math.max(onRed, onBlue) + red[i];         //@ cross
        onBlue = onRed;                                   //@ cross
        i++;                                              //@ cross
        j++;                                              //@ cross
      }
    }
    return Math.max(onRed, onBlue);                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long mostPoints(const vector<int>& red, const vector<int>& blue) {
  const int n = red.size(), m = blue.size();
  int i = 0, j = 0;                                     //@ begin
  long long onRed = 0, onBlue = 0;                      //@ begin
  while (i < n || j < m) {
    if (j == m || (i < n && red[i] < blue[j])) {
      onRed += red[i];                                  //@ red
      i++;                                              //@ red
    } else if (i == n || blue[j] < red[i]) {
      onBlue += blue[j];                                //@ blue
      j++;                                              //@ blue
    } else {
      onRed = max(onRed, onBlue) + red[i];              //@ cross
      onBlue = onRed;                                   //@ cross
      i++;                                              //@ cross
      j++;                                              //@ cross
    }
  }
  return max(onRed, onBlue);                            //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Follows the larger next number',
      js: `
function mostPoints(red, blue) {
  const paths = [red, blue], places = paths.map((path) => new Map(path.map((field, i) => [field, i])));
  let me = blue[0] > red[0] ? 1 : 0, i = 0, total = 0;
  while (i < paths[me].length) {
    const field = paths[me][i], j = places[1 - me].get(field);
    total += field;
    i++;
    if (j !== undefined && (paths[1 - me][j + 1] ?? 0) > (paths[me][i] ?? 0)) {
      me = 1 - me;
      i = j + 1;
    }
  }
  return total;
}
`,
    },
    {
      name: 'Takes one path as a whole',
      js: `
function mostPoints(red, blue) {
  const sum = (path) => path.reduce((a, b) => a + b, 0);
  return Math.max(sum(red), sum(blue));
}
`,
    },
    {
      name: 'Counts a shared field twice',
      js: `
function mostPoints(red, blue) {
  let i = 0, j = 0, total = 0, redPart = 0, bluePart = 0;
  while (i < red.length || j < blue.length) {
    const a = red[i] ?? Infinity, b = blue[j] ?? Infinity;
    if (a <= b) {
      redPart += a;
      i++;
    }
    if (b <= a) {
      bluePart += b;
      j++;
    }
    if (a === b) {
      total += Math.max(redPart, bluePart);
      redPart = a;
      bluePart = b;
    }
  }
  return total + Math.max(redPart, bluePart);
}
`,
    },
    {
      name: 'Stops when one path has ended',
      js: `
function mostPoints(red, blue) {
  let i = 0, j = 0, onRed = 0, onBlue = 0;
  while (i < red.length && j < blue.length) {
    if (red[i] < blue[j]) onRed += red[i++];
    else if (blue[j] < red[i]) onBlue += blue[j++];
    else {
      onRed = onBlue = Math.max(onRed, onBlue) + red[i];
      i++;
      j++;
    }
  }
  return Math.max(onRed, onBlue);
}
`,
    },
    {
      name: 'Adds up in 32 bits',
      js: `
function mostPoints(red, blue) {
  let i = 0, j = 0, onRed = 0, onBlue = 0;
  while (i < red.length || j < blue.length) {
    const a = red[i] ?? Infinity, b = blue[j] ?? Infinity;
    if (a < b) onRed = (onRed + red[i++]) | 0;
    else if (b < a) onBlue = (onBlue + blue[j++]) | 0;
    else {
      onRed = onBlue = (Math.max(onRed, onBlue) + a) | 0;
      i++;
      j++;
    }
  }
  return Math.max(onRed, onBlue);
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking only one field ahead', text: 'On a crossing the next number says little. Many small fields can be worth more than one large one. Compare the sums up to the next crossing.', wrong: 'Follows the larger next number', shows: { red: [5, 9], blue: [5, 6, 7, 8] } },
    { title: 'Adding the crossing to both parts', text: 'A shared field ends one part and must not begin the next one with its number still in the sum. It is one field, so it counts once.', wrong: 'Counts a shared field twice', shows: { red: [7], blue: [7] } },
    { title: 'Ending the walk too early', text: 'When one path is through, the other one may go on for a long time, and its fields still count. Let the loop run until both are through.', wrong: 'Stops when one path has ended', shows: { red: [3], blue: [1, 2, 3, 4, 5, 6] } },
    { title: 'An int for the sum', text: 'The numbers fit in 32 bits, but three of them may not. The total can come to about 400 trillion, so it needs 64 bits.' },
  ],
  questions: [
    { q: 'Is this greedy or dynamic programming?', a: 'Both words fit. Seen from the parts it is greedy: take the larger sum each time. Seen from the two totals it is a table with two columns, of which only the last row is kept.' },
    { q: 'How do I find the way itself?', a: 'Write down at each crossing which total was larger. At the end go back from the last crossing to the first and read the path you came on for each part.' },
    { q: 'What if the numbers can be negative?', a: 'Nothing changes, as long as both lists rise. On every crossing the larger total still wins, also when both are below 0.' },
    { q: 'What if the result is asked for as a remainder?', a: 'Keep the full totals for the comparison and take the remainder at the very end. A remainder can be small although the number behind it is the larger one.' },
    { q: 'Do the lists have to be sorted?', a: 'Yes. The order makes both paths meet the shared fields in the same sequence. Without it two crossings could come in a different order on each path, and you might walk in a circle.' },
  ],
  related: ['common-time-of-two-calendars', 'common-values-of-three-sorted-lists', 'merge-two-sorted-lists-in-place', 'cheapest-way-through-a-grid'],
}
