const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const sidesOf = (r, n, least, most) => upTo(n).map(() => r.int(least, most))
const sign = (a, b) => (a > b ? '1' : a < b ? '2' : '=')
const TABLE = { type: 'grid', look: 'table', label: 'who wins: 1 for the first, 2 for the second' }
const cases = (k) => (k === 1 ? '1 case' : `${k} cases`)
// The table of all cases, with the first rows filled in
const table = (first, second, filled, tone = {}) => ({ rows: first.map((a, i) => second.map((b) => (i < filled ? sign(a, b) : ''))), top: second.map(String), left: first.map(String), tone })
const cellsWith = (first, second, filled, mark) => first.flatMap((a, i) => second.flatMap((b, j) => (i < filled && sign(a, b) === mark ? [[i, j]] : [])))

export default {
  rank: 23008,
  title: 'Which die wins more often',
  also: ['compare two dice', 'count pairs where one number is larger', 'chance that one die beats another', 'nontransitive dice'],
  level: 'easy',
  sections: ['number-theory', 'dp-advanced'],
  parts: { games: 'score-and-chance', 'dp-advanced': 'chance' },
  tags: ['probability', 'counting', 'sorting', 'two pointers'],
  topics: ['sorting'],
  about: 'Two dice with any numbers on their sides are thrown, and the higher number wins. Count the cases each of them wins.',

  task: [
    'In the shop of a wood carver lie two strange dice. Their sides carry whole numbers that somebody has carved as they liked. A number may stand on several sides of a die, and the two dice may have different numbers of sides. Each side of a die comes up equally often.',
    'You and a friend throw one die each, and the higher number wins. Equal numbers are a draw. Every side of `first` can meet every side of `second`, and each such meeting is one case. Two sides with the same number are still two sides, so they make two cases.',
    'Return two numbers: in how many cases the first die wins, and in how many the second one does.',
  ],
  call: {
    name: 'casesWon',
    takes: {
      first: { type: 'int[]', label: 'Sides of the first die', min: -1000000, max: 1000000, least: 1, upTo: 1000, most: 6 },
      second: { type: 'int[]', label: 'Sides of the second die', min: -1000000, max: 1000000, least: 1, upTo: 1000, most: 6 },
    },
    gives: 'int[]',
  },
  examples: [
    { in: { first: [3, 11, 2, 3], second: [3, 4, 3] }, out: [3, 5], why: 'The 11 wins all its 3 cases. The 2 loses all 3, and each 3 loses to the 4. The other 4 of the 12 cases are draws. So the second die wins more often, although the first has the higher average.' },
    { in: { first: [6, 1], second: [5, 2, 8, 3, 1] }, out: [4, 5], why: 'The 6 beats 5, 2, 3 and 1 and loses to the 8. The 1 loses 4 times and is level with the other 1.' },
    { in: { first: [7, 7], second: [7] }, out: [0, 0], why: 'Both cases are draws, so nobody wins any.' },
  ],
  limits: [
    { is: '1 to 1,000 sides on each die', so: 'There are at most 1,000,000 cases. A computer can go through all of them.' },
    { is: 'Numbers from -1,000,000 to 1,000,000', so: 'There may be negative numbers and zeros. They are compared like all others.' },
  ],
  hints: [
    'How many cases are there with 4 sides on one die and 3 on the other? Write them down as a table.',
    'Each case is a win for the first die, a win for the second one, or a draw. So you need two counters, and a draw changes neither.',
    'To be quicker, sort both dice. If a side beats two sides of the other die, does a higher side beat these two as well?',
  ],
  asks: {
    views: { table: TABLE },
    *steps({ first, second }) {
      const show = (say, filled, tone) => ({ say, table: table(first, second, filled, tone) })
      yield show('The first die has 4 sides, here on the left. The second has 3, here on top. That makes 12 cases.', 0)
      yield show('The first die shows 3. Against 3 it is a draw, twice, and against 4 the second die wins.', 1, { now: [[0, 0], [0, 1], [0, 2]] })
      yield show('The 11 is higher than everything on the other die. Three cases for the first.', 2, { now: [[1, 0], [1, 1], [1, 2]] })
      yield show('The 2 loses against all, and the other 3 does what the first one did. It is a side of its own and counts again.', 4, { now: [[3, 0], [3, 1], [3, 2]] })
      yield show('The first die wins 3 cases and the second 5. Return both numbers, without the draws.', 4, { good: cellsWith(first, second, 4, '1'), bad: cellsWith(first, second, 4, '2') })
    },
  },
  hidden: [
    { name: 'One side each', in: { first: [8], second: [9] }, breaks: 'Starting to compare with the second side, or asking for at least two. Here one single case decides.' },
    { name: 'One very high side', in: { first: [1, 60, 1, 1], second: [2, 2] }, breaks: 'Comparing averages or sums. The 60 makes the average high, but it comes up in only one of four throws.', catches: ['Compares the sides place by place'] },
    { name: 'The same number on many sides', in: { first: [4, 4, 4], second: [4, 1, 4] }, breaks: 'Putting the sides into a set. Three sides with a 4 are three cases each time, not one.', catches: ['Counts equal sides only once'] },
    { name: 'Many draws', in: { first: [5, 0, 5], second: [0, 5] }, breaks: 'Taking everything that is no win of the first die as a win of the second. Half of the cases are draws.', catches: ['Gives the draws to the second die', 'Gives the draws to both'] },
    { name: 'Numbers below zero', in: { first: [-3, 0, -1], second: [-2, -2] }, breaks: 'Starting with 0 as the highest number so far, or taking a 0 for an empty side.' },
    { name: 'The second die has more sides', in: { first: [3], second: [1, 2, 4, 5, 6] }, breaks: 'Using the number of sides of the first die for both loops. The sides behind it are then never seen.', catches: ['Takes both dice for equally large'] },
    { name: 'Sides in any order', in: { first: [9, 2, 6, 2], second: [5, 8, 1] }, breaks: 'Walking through both dice side by side without sorting them first.', catches: ['Walks along without sorting'] },
    { name: 'The highest and the lowest number', in: { first: [1000000, -1000000], second: [-1000000, 1000000] }, breaks: 'A made-up border such as 999,999 for “higher than all sides”. Each die wins one case, and two are draws.' },
    { name: 'Largest dice, one wins every case', size: 1000, make: (r, n) => ({ first: sidesOf(r, n, 1, 1000000), second: sidesOf(r, n, -1000000, 0) }), want: ({ first, second }) => [first.length * second.length, 0], breaks: 'A counter that is too small. All 1,000,000 cases go to the first die.', catches: ['Compares the sides place by place'] },
    { name: 'Largest dice, few different numbers', size: 1000, make: (r, n) => ({ first: sidesOf(r, n, 0, 3), second: sidesOf(r, n, 0, 3) }), breaks: 'Anything wrong with equal numbers. About a quarter of all cases are draws here.', catches: ['Gives the draws to the second die', 'Counts equal sides only once'] },
    { name: 'Different sizes', size: 1000, make: (r, n) => ({ first: sidesOf(r, Math.max(1, n >> 2), -1000, 1000), second: sidesOf(r, n, -1000, 1000) }), breaks: 'Mixing up the two lengths, which is hard to see with dice of the same size.', catches: ['Takes both dice for equally large'] },
    { name: 'Largest dice by chance', size: 1000, make: 'random', breaks: 'Small slips at the ends of the sorted dice. With a million cases they show in the last digits.' },
  ],
  random: (r, n) => (n ? { first: sidesOf(r, n, -1000000, 1000000), second: sidesOf(r, n, -1000000, 1000000) } : { first: sidesOf(r, r.int(1, 6), 0, 9), second: sidesOf(r, r.int(1, 6), 0, 9) }),
  worst: (n) => ({ first: upTo(n).map((i) => n - i), second: upTo(n).map((i) => n - i) }),

  approaches: [
    {
      id: 'all-cases',
      name: 'Go through all cases',
      time: 'O(a · b)', space: 'O(1)', growth: false,
      cost: 'Each of the a sides meets each of the b sides once. With 1,000 sides on both dice that is 1,000,000 comparisons, which takes a moment in Python and next to nothing in the others.',
      idea: [
        'Take two counters, one for each die, and two loops, one inside the other. The outer one goes through the sides of the first die, the inner one through the sides of the second.',
        'For each pair of sides compare the numbers. If the first is higher, its counter goes up, if the second is higher, the other one does. At equal numbers nothing happens.',
      ],
      right: 'The two loops meet every pair of sides exactly once, and a pair is exactly one case. Each case is counted for the die with the higher number and for nobody else, and that is how the winner is defined.',
      use: 'For real dice, and whenever the number of pairs is small enough. It works for any rule that says who wins a case.',
      views: { table: TABLE },
      *steps({ first, second }) {
        let one = 0, two = 0
        yield { at: 'begin', say: `${first.length} times ${second.length} sides make ${cases(first.length * second.length)}. Both counters begin at 0.`, vars: { one, two }, table: table(first, second, 0) }
        for (const [i, a] of first.entries()) {
          const wins = second.filter((b) => a > b).length, losses = second.filter((b) => a < b).length, draws = second.length - wins - losses
          one += wins
          two += losses
          const parts = [wins && `${wins} ${wins === 1 ? 'win' : 'wins'}`, losses && `${losses} ${losses === 1 ? 'loss' : 'losses'}`, draws && `${draws} ${draws === 1 ? 'draw' : 'draws'}`].filter(Boolean)
          yield { at: ['compare', ...(wins ? ['first'] : []), ...(second.some((b) => a <= b) ? ['other'] : []), ...(losses ? ['second'] : [])], say: `The first die shows ${a}: ${spoken(parts)}. So far ${one} to ${two}.`, vars: { one, two }, table: table(first, second, i + 1, { now: second.map((_, j) => [i, j]) }) }
        }
        yield { at: 'end', say: `All cases are counted. Return ${one} and ${two}.`, vars: { one, two }, table: table(first, second, first.length, { good: cellsWith(first, second, first.length, '1'), bad: cellsWith(first, second, first.length, '2') }) }
        return [one, two]
      },
      code: {
        python: `
def cases_won(first, second):
    one = two = 0                                    #@ begin
    for a in first:
        for b in second:
            if a > b:                                #@ compare
                one += 1                             #@ first
            elif a < b:                              #@ other
                two += 1                             #@ second
    return [one, two]                                #@ end
`,
        js: `
function casesWon(first, second) {
  let one = 0, two = 0;                              //@ begin
  for (const a of first) {
    for (const b of second) {
      if (a > b) {                                   //@ compare
        one++;                                       //@ first
      } else if (a < b) {                            //@ other
        two++;                                       //@ second
      }
    }
  }
  return [one, two];                                 //@ end
}
`,
        java: `
class Solution {
  static int[] casesWon(int[] first, int[] second) {
    int one = 0, two = 0;                            //@ begin
    for (int a : first) {
      for (int b : second) {
        if (a > b) {                                 //@ compare
          one++;                                     //@ first
        } else if (a < b) {                          //@ other
          two++;                                     //@ second
        }
      }
    }
    return new int[] {one, two};                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> casesWon(const vector<int>& first, const vector<int>& second) {
  int one = 0, two = 0;                              //@ begin
  for (int a : first) {
    for (int b : second) {
      if (a > b) {                                   //@ compare
        one++;                                       //@ first
      } else if (a < b) {                            //@ other
        two++;                                       //@ second
      }
    }
  }
  return {one, two};                                 //@ end
}
`,
      },
    },
    {
      id: 'sort-and-walk',
      name: 'Sort both dice and walk along once',
      time: 'O(a log a + b log b)', space: 'O(a + b)', growth: false,
      cost: 'Sorting is the largest part, with about 10 rounds over 1,000 sides. After it the two pointers move at most b steps each.',
      idea: [
        'Sort the sides of both dice. Then go through the sides of the first die from the lowest to the highest.',
        'For each of them you need two numbers about the second die: how many sides are lower, and how many are lower or equal. The first number is the wins. What is left above the second number is the losses.',
        'When the side of the first die grows, both numbers can only grow as well. So two pointers move to the right and never have to go back.',
      ],
      right: 'In a sorted die all lower sides stand at the front. So the pointer `lower` stops exactly behind the sides that lose against the current one, and `level` behind those that do not win. Everything that was lower than an earlier side is lower than the next one too, so nothing in front of a pointer has to be looked at again.',
      use: 'When the lists are long. With 100,000 numbers each it takes a fraction of a second, while 10 billion pairs would take far too long.',
      views: { first: { type: 'row', label: 'first die, sorted', index: false }, second: { type: 'row', label: 'second die, sorted', index: false } },
      *steps({ first, second }) {
        const f = [...first].sort((a, b) => a - b), s = [...second].sort((a, b) => a - b), b = s.length
        let lower = 0, level = 0, one = 0, two = 0
        yield { at: 'sort', say: 'Sort both dice. The order of the sides changes nothing about the cases.', vars: {}, first: { cells: f }, second: { cells: s } }
        for (const [i, a] of f.entries()) {
          const before = [lower, level]
          while (lower < b && s[lower] < a) lower++
          while (level < b && s[level] <= a) level++
          one += lower
          two += b - level
          yield {
            at: ['lower', 'level', 'count'], vars: { a, lower, level, one, two },
            say: `For ${a} the second die has ${lower} lower, ${level - lower} equal and ${b - level} higher sides.${i && before[0] === lower && before[1] === level ? ' The pointers stay.' : ''} Now it is ${one} to ${two}.`,
            first: { cells: f, tone: { now: [i], kept: upTo(i) } },
            second: { cells: s, tone: { good: upTo(lower), pair: upTo(level).slice(lower), bad: upTo(b).slice(level) } },
          }
        }
        yield { at: 'end', say: `Every side of the first die has met the whole second die. Return ${one} and ${two}.`, vars: { one, two }, first: { cells: f }, second: { cells: s } }
        return [one, two]
      },
      code: {
        python: `
def cases_won(first, second):
    first, second = sorted(first), sorted(second)    #@ sort
    b = len(second)
    lower = level = one = two = 0
    for a in first:
        while lower < b and second[lower] < a:       #@ lower
            lower += 1
        while level < b and second[level] <= a:      #@ level
            level += 1
        one += lower                                 #@ count
        two += b - level                             #@ count
    return [one, two]                                #@ end
`,
        js: `
function casesWon(first, second) {
  const f = [...first].sort((x, y) => x - y);        //@ sort
  const s = [...second].sort((x, y) => x - y);       //@ sort
  let lower = 0, level = 0, one = 0, two = 0;
  for (const a of f) {
    while (lower < s.length && s[lower] < a) lower++;    //@ lower
    while (level < s.length && s[level] <= a) level++;   //@ level
    one += lower;                                    //@ count
    two += s.length - level;                         //@ count
  }
  return [one, two];                                 //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] casesWon(int[] first, int[] second) {
    int[] f = first.clone(), s = second.clone();     //@ sort
    Arrays.sort(f);                                  //@ sort
    Arrays.sort(s);                                  //@ sort
    int lower = 0, level = 0, one = 0, two = 0;
    for (int a : f) {
      while (lower < s.length && s[lower] < a) lower++;    //@ lower
      while (level < s.length && s[level] <= a) level++;   //@ level
      one += lower;                                  //@ count
      two += s.length - level;                       //@ count
    }
    return new int[] {one, two};                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> casesWon(vector<int> first, vector<int> second) {
  sort(first.begin(), first.end());                  //@ sort
  sort(second.begin(), second.end());                //@ sort
  int b = second.size();
  int lower = 0, level = 0, one = 0, two = 0;
  for (int a : first) {
    while (lower < b && second[lower] < a) lower++;  //@ lower
    while (level < b && second[level] <= a) level++; //@ level
    one += lower;                                    //@ count
    two += b - level;                                //@ count
  }
  return {one, two};                                 //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Gives the draws to the second die',
      js: `
function casesWon(first, second) {
  let one = 0;
  for (const a of first) for (const b of second) if (a > b) one++;
  return [one, first.length * second.length - one];
}
`,
    },
    {
      name: 'Gives the draws to both',
      js: `
function casesWon(first, second) {
  let one = 0, two = 0;
  for (const a of first) {
    for (const b of second) {
      if (a >= b) one++;
      if (a <= b) two++;
    }
  }
  return [one, two];
}
`,
    },
    {
      name: 'Counts equal sides only once',
      js: `
function casesWon(first, second) {
  let one = 0, two = 0;
  for (const a of new Set(first)) {
    for (const b of new Set(second)) {
      if (a > b) one++;
      else if (a < b) two++;
    }
  }
  return [one, two];
}
`,
    },
    {
      name: 'Compares the sides place by place',
      js: `
function casesWon(first, second) {
  let one = 0, two = 0;
  for (let i = 0; i < Math.min(first.length, second.length); i++) {
    if (first[i] > second[i]) one++;
    else if (first[i] < second[i]) two++;
  }
  return [one, two];
}
`,
    },
    {
      name: 'Takes both dice for equally large',
      js: `
function casesWon(first, second) {
  let one = 0, two = 0;
  for (let i = 0; i < first.length; i++) {
    for (let j = 0; j < first.length; j++) {
      if (first[i] > second[j]) one++;
      else if (first[i] < second[j]) two++;
    }
  }
  return [one, two];
}
`,
    },
    {
      name: 'Walks along without sorting',
      js: `
function casesWon(first, second) {
  let lower = 0, level = 0, one = 0, two = 0;
  for (const a of first) {
    while (lower < second.length && second[lower] < a) lower++;
    while (level < second.length && second[level] <= a) level++;
    one += lower;
    two += second.length - level;
  }
  return [one, two];
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the draws', text: 'The cases the second die wins are not all the rest. Between the wins of both lie the draws, and they belong to nobody.', wrong: 'Gives the draws to the second die', shows: { first: [5, 0, 5], second: [0, 5] } },
    { title: 'Believing the average', text: 'The average says how high a die throws, not how often it is higher. One side with an 11 or a 60 lifts it a lot and still comes up only once in a while. Count cases instead.' },
    { title: 'Using a set', text: 'A number on three sides comes up three times as often. In a set only one of them is left, and the cases get too few.', wrong: 'Counts equal sides only once', shows: { first: [4, 4, 4], second: [4, 1, 4] } },
    { title: 'Comparing the first side with the first', text: 'The dice do not know in which order their sides were written down. Each side can meet each side of the other die, so two loops inside each other are needed, or sorting.', wrong: 'Compares the sides place by place', shows: { first: [9, 2, 6, 2], second: [5, 8, 1] } },
  ],
  questions: [
    { q: 'How do I get chances out of the two numbers?', a: 'Divide by the number of all cases, a · b. With 3 and 5 of 12 cases the first die wins with a chance of 25 %, the second with about 42 %, and a third of all throws are draws.' },
    { q: 'Is there always a best die in a set?', a: 'No. Take the dice 1, 4, 4, 7 and 3, 3, 3, 6 and 2, 2, 5, 8. The first beats the second in 10 of 16 cases, the second beats the third in 9, and the third beats the first in 9. So whoever chooses last has the better chance.' },
    { q: 'What would change with 100,000 sides?', a: 'Going through all cases would take 10 billion comparisons, so only the sorted way is left. And the numbers of cases no longer fit into 32 bits, so Java and C++ need the type with 64 bits for the two counters.' },
    { q: 'Can I use a binary search instead of the pointers?', a: 'Yes. Sort only the second die and search each side of the first one in it, once for the place before equal numbers and once for the place behind them. That takes a little longer, but the first die may then stay unsorted.' },
    { q: 'And if each player throws twice and adds?', a: 'Build the die of the sums first: every side plus every side, which is b · b sides for a die with b sides. Then compare these two dice as before. For more throws count how often each sum comes up instead of listing them all.' },
  ],
  related: ['rock-paper-scissors-over-many-rounds', 'win-as-many-duels-as-possible', 'ways-to-throw-a-sum', 'chance-to-stop-within-a-range'],
}
