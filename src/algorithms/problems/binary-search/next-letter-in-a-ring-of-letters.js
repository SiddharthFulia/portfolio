const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const abc = 'abcdefghijklmnopqrstuvwxyz'
const inOrder = (letters) => [...letters].sort().join('')
const places = (n) => (n === 1 ? '1 place' : `${n} places`)

export default {
  rank: 8001,
  title: 'Next letter in a ring of letters',
  known: ['upper bound'],
  also: ['find smallest letter greater than target', 'next greater letter', 'circular sorted array search'],
  level: 'easy',
  parts: { 'binary-search': 'sorted-list' },
  tags: ['binary search'],
  topics: ['searching', 'arrays'],
  about: 'Find the first letter after a given one in a sorted list that begins again at the front when it ends.',

  task: [
    'In a summer camp the tables are set by first letters: one evening everybody whose name begins with the same letter does it together. `initials` holds the first letter of each name, sorted from a to z, so the same letter can stand there many times.',
    'Yesterday it was the turn of letter `last`. Perhaps nobody in the camp has this letter any more, because a child has gone home. Return the letter whose turn it is today: the first one in the list that comes later in the alphabet than `last`.',
    'When no letter in the list comes later, the round begins again, and it is the turn of the first letter in the list.',
  ],
  call: {
    name: 'nextTurn',
    takes: {
      initials: { type: 'string', label: 'First letters, sorted', letters: 'a-z', lettersSay: 'only small letters from a to z', least: 1, upTo: 100000, most: 10 },
      last: { type: 'char', label: 'Letter of yesterday', letters: 'a-z', lettersSay: 'one small letter from a to z' },
    },
    gives: 'char',
    valid: ({ initials }) => (/^a*b*c*d*e*f*g*h*i*j*k*l*m*n*o*p*q*r*s*t*u*v*w*x*y*z*$/.test(initials) ? undefined : 'First letters: they have to be sorted from a to z.'),
  },
  examples: [
    { in: { initials: 'bbdfffkt', last: 'f' }, out: 'k', why: 'Three names begin with f, and they all had their turn yesterday. The first letter after f in the list is k.' },
    { in: { initials: 'ceggr', last: 'r' }, out: 'c', why: 'Nothing comes after r, so the round begins again with c. Nobody has an a or a b.' },
    { in: { initials: 'adhpw', last: 'e' }, out: 'h', why: 'No name begins with e today. The first later letter in the list is still h.' },
  ],
  limits: [
    { is: '1 to 100,000 letters', so: 'Walking along the list can pass all 100,000 of them. Halving looks at 17.' },
    { is: 'Small letters a to z, equal ones allowed', so: 'A search that stops at any equal letter is not done. Thousands of the same can follow.', met: ({ initials }) => new Set(initials).size === 26 },
  ],
  hints: [
    'Ask one thing of each letter in the list: does it come later than `last`? How do the answers lie in a sorted list?',
    'First there are only no, then only yes. You look for the first yes, and a look at the middle tells you on which side it is.',
    'Let the place behind the last letter be a possible result too. It means that no letter comes later. How do you get from there to place 0?',
  ],
  asks: {
    views: { initials: { type: 'row', label: 'initials' } },
    *steps({ initials, last }) {
      const draw = (say, tone = {}) => ({ say, vars: { last }, initials: { cells: initials, tone } })
      yield draw('Eight names, and their first letters are sorted from a to z.')
      yield draw('Yesterday it was the turn of f. All three of them set the tables together.', { kept: [3, 4, 5] })
      yield draw('So another f is not the answer today. The letter has to come later than f.', { bad: [3, 4, 5] })
      yield draw('k and t come later. The first of the two counts: today it is k.', { pair: [7], good: [6] })
      yield draw('After t the list is at its end. Then the round begins again with b, not with a.', { pair: [7], good: [0] })
    },
  },
  hidden: [
    { name: 'One child alone', in: { initials: 'q', last: 'q' }, breaks: 'Going round until a later letter comes. There is none, so the turn goes back to the same q.', catches: ['Begins again at a'] },
    { name: 'Nobody has this letter', in: { initials: 'behmp', last: 'k' }, breaks: 'Looking for `last` in the list and taking its neighbour. There is no k, and the letter after it is m.', catches: ['Takes the neighbour of the letter itself'] },
    { name: 'Later than all letters', in: { initials: 'cdk', last: 'z' }, breaks: 'Leaving out the place behind the list. All letters come before z, so the round begins again with c.', catches: ['Ends at the last letter', 'Begins again at a'] },
    { name: 'Earlier than all letters', in: { initials: 'gkp', last: 'a' }, breaks: 'A range that shrinks past the first place. The very first letter is the answer here.' },
    { name: 'The same letter seven times', in: { initials: 'aaaaaaab', last: 'a' }, breaks: 'Stopping at the first a or at any other. Six more follow, and only the last letter is a later one.', catches: ['Takes an equal letter'] },
    { name: 'The middle is the answer', in: { initials: 'adhpw', last: 'f' }, breaks: 'Throwing the middle away when it comes later than `last`. The h stands just there and is the answer.', catches: ['Drops the middle when it goes left'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Long blocks of the same letter, thousands each. A search that lands in one of them has to go on to its end.' },
    { name: 'Largest size, one later letter', size: 100000, make: (r, n) => ({ initials: `${'a'.repeat(n - 1)}b`, last: 'a' }), want: () => 'b', breaks: 'Halving up to some a and taking the letter beside it. 99,999 equal letters stand in front of the b.', catches: ['Takes an equal letter'] },
    { name: 'Largest size, round the ring', size: 100000, make: 'worst', want: ({ initials }) => initials[0], breaks: 'Reading behind the end of the list. None of the 100,000 letters comes later, so the first one is meant.', catches: ['Ends at the last letter', 'Begins again at a'] },
  ],
  random(r, n = r.int(1, 10)) {
    const letters = r.chance(0.5) && n <= 10 ? abc.slice(0, 6) : abc, own = r.list(n, () => r.pick(letters))
    return { initials: inOrder(own), last: n > 10 ? r.pick(abc.slice(5, 20)) : r.chance(0.6) ? r.pick(own) : r.pick(letters) }
  },
  worst: (n) => ({ initials: range(0, n).map((i) => abc[1 + Math.floor((i * 24) / n)]).join(''), last: 'y' }),

  approaches: [
    {
      id: 'walk',
      name: 'Walk until a later letter comes',
      time: 'O(n)', space: 'O(1)',
      cost: 'One comparison for each letter that is not later, up to 100,000 when the round begins again.',
      idea: [
        'Go through the list from the front and compare each letter with `last`. The first one that comes later has the turn.',
        'When the walk reaches the end without finding one, take the letter at the front.',
      ],
      right: 'The list is sorted, so the first later letter is also the smallest of all later ones. No name can come between. And if the walk meets none, there is none, which is the case in which the round begins again.',
      use: 'For a list with a few dozen letters, or when it is read once from front to back anyway.',
      views: { initials: { type: 'row', label: 'initials' } },
      *steps({ initials, last }) {
        const n = initials.length
        const draw = (at, say, more = {}, vars = {}) => ({ at, say, vars: { last, ...vars }, initials: { cells: initials, ...more } })
        yield draw('walk', `Yesterday it was ${last}. Go from the front until a letter comes later.`)
        for (let i = 0; i < n;) {
          if (initials[i] > last) {
            yield draw('later', `${initials[i]} comes later than ${last}. It is the first such letter, so it has the turn.`, { at: { i }, tone: { kept: range(0, i), good: [i] } }, { i })
            return initials[i]
          }
          // Equal letters are one thought, so they are one step
          const first = i, x = initials[i]
          while (i < n && initials[i] === x) i++
          const many = i - first, all = many === 1 ? '' : many === 2 ? ', both of them' : `, all ${many} of them`
          yield draw('walk', x === last ? `${x} had its turn yesterday${all}. Equal is not later, so go on.` : `${x} comes before ${last}${all}. Go on.`, { at: { i: i - 1 }, tone: { kept: range(0, first), now: range(first, i) } }, { i: i - 1 })
        }
        yield draw('round', `The list ends and nothing came later. The round begins again with ${initials[0]}.`, { tone: { kept: range(1, n), good: [0] } })
        return initials[0]
      },
      code: {
        python: `
def next_turn(initials, last):
    for letter in initials:          #@ walk
        if letter > last:
            return letter            #@ later
    return initials[0]               #@ round
`,
        js: `
function nextTurn(initials, last) {
  for (const letter of initials) {   //@ walk
    if (letter > last) {
      return letter;                 //@ later
    }
  }
  return initials[0];                //@ round
}
`,
        java: `
class Solution {
  static char nextTurn(String initials, char last) {
    for (int i = 0; i < initials.length(); i++) {   //@ walk
      if (initials.charAt(i) > last) {
        return initials.charAt(i);                  //@ later
      }
    }
    return initials.charAt(0);                      //@ round
  }
}
`,
        cpp: `
#include <string>
using namespace std;

char nextTurn(const string& initials, char last) {
  for (char letter : initials) {     //@ walk
    if (letter > last) {
      return letter;                 //@ later
    }
  }
  return initials[0];                //@ round
}
`,
      },
    },
    {
      id: 'halve-and-wrap',
      name: 'Halve up to the first later letter',
      time: 'O(log n)', space: 'O(1)',
      cost: 'Each look at a middle letter halves the possible places. 100,000 letters leave 100,001 places, and 17 looks settle them.',
      idea: [
        'In a sorted list all letters that are not later stand in front, and all later ones behind them. The answer is the first letter behind this border.',
        'Keep the places that can still be it, from `lo` to `hi`. If the middle letter is not later, the border lies behind it, and an equal letter counts as not later. If it is later, it can be the answer itself, so it stays in.',
        'The place behind the list is possible too. It means that nothing comes later. The remainder after dividing by the length turns exactly this place into 0 and leaves all others alone.',
      ],
      right: 'Everything left of `lo` is known to be not later, and everything from `hi` on is known to be later. Both are true at the start, when nothing is known, and each round keeps them true. When the two meet, no place is left between: `lo` is the first later letter, or the end of the list, which is the front of the next round.',
      use: 'For long lists, and whenever the same list is asked many times. Times of day, weekdays and places on a circle work the same way.',
      views: { initials: { type: 'row', label: 'initials' } },
      *steps({ initials, last }) {
        const n = initials.length
        let lo = 0, hi = n
        const known = (but) => ({ kept: range(0, lo).filter((i) => i !== but), pair: range(hi, n).filter((i) => i !== but) })
        yield { at: 'begin', say: `The next turn can be at any place from 0 to ${n}. Place ${n}, behind the list, would mean: nothing comes later.`, vars: { last, lo, hi }, initials: { cells: initials, at: { lo, hi } } }
        while (lo < hi) {
          const middle = (lo + hi) >> 1, x = initials[middle], later = x > last
          if (later) hi = middle; else lo = middle + 1
          const left = lo === hi ? `That leaves place ${lo} alone` : `${places(hi - lo + 1)} left, ${lo} to ${hi}`
          yield { at: later ? 'left' : 'right', say: `${x} in the middle ${later ? `comes later than ${last}. It may be the first one, so keep it and drop all behind it` : x === last ? 'had its turn yesterday. Everything up to here is out' : `comes before ${last}. Everything up to here is out`}. ${left}.`, vars: { last, lo, middle, hi }, initials: { cells: initials, at: { lo, middle, hi }, tone: { ...known(middle), now: [middle] } } }
        }
        const place = lo % n
        yield { at: 'done', say: lo === n ? `The border is behind the list: no letter comes later. ${n} divided by ${n} leaves 0, so the round begins again with ${initials[0]}.` : `Before this place no letter comes later than ${last}, from here on all do. The first of them is ${initials[place]}.`, vars: { last, lo }, initials: { cells: initials, at: { lo }, tone: { kept: range(0, lo).filter((i) => i !== place), good: [place], pair: range(lo + 1, n) } } }
        return initials[place]
      },
      code: {
        python: `
def next_turn(initials, last):
    lo, hi = 0, len(initials)              #@ begin
    while lo < hi:
        middle = (lo + hi) // 2
        if initials[middle] <= last:
            lo = middle + 1                #@ right
        else:
            hi = middle                    #@ left
    return initials[lo % len(initials)]    #@ done
`,
        js: `
function nextTurn(initials, last) {
  let lo = 0, hi = initials.length;                   //@ begin
  while (lo < hi) {
    const middle = (lo + hi) >> 1;
    if (initials[middle] <= last) lo = middle + 1;    //@ right
    else hi = middle;                                 //@ left
  }
  return initials[lo % initials.length];              //@ done
}
`,
        java: `
class Solution {
  static char nextTurn(String initials, char last) {
    int lo = 0, hi = initials.length();                     //@ begin
    while (lo < hi) {
      int middle = (lo + hi) / 2;
      if (initials.charAt(middle) <= last) lo = middle + 1; //@ right
      else hi = middle;                                     //@ left
    }
    return initials.charAt(lo % initials.length());         //@ done
  }
}
`,
        cpp: `
#include <string>
using namespace std;

char nextTurn(const string& initials, char last) {
  int n = initials.size();
  int lo = 0, hi = n;                                 //@ begin
  while (lo < hi) {
    int middle = (lo + hi) / 2;
    if (initials[middle] <= last) lo = middle + 1;    //@ right
    else hi = middle;                                 //@ left
  }
  return initials[lo % n];                            //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes an equal letter',
      js: `
function nextTurn(initials, last) {
  let lo = 0, hi = initials.length;
  while (lo < hi) {
    const middle = (lo + hi) >> 1;
    if (initials[middle] < last) lo = middle + 1;
    else hi = middle;
  }
  return initials[lo % initials.length];
}
`,
    },
    {
      name: 'Ends at the last letter',
      js: `
function nextTurn(initials, last) {
  let lo = 0, hi = initials.length - 1;
  while (lo < hi) {
    const middle = (lo + hi) >> 1;
    if (initials[middle] <= last) lo = middle + 1;
    else hi = middle;
  }
  return initials[lo];
}
`,
    },
    {
      name: 'Takes the neighbour of the letter itself',
      js: `
function nextTurn(initials, last) {
  const place = initials.lastIndexOf(last);
  return initials[(place + 1) % initials.length];
}
`,
    },
    {
      name: 'Drops the middle when it goes left',
      js: `
function nextTurn(initials, last) {
  let lo = 0, hi = initials.length;
  while (lo < hi) {
    const middle = (lo + hi) >> 1;
    if (initials[middle] <= last) lo = middle + 1;
    else hi = middle - 1;
  }
  return initials[Math.max(lo, 0) % initials.length];
}
`,
    },
    {
      name: 'Begins again at a',
      js: `
function nextTurn(initials, last) {
  for (const letter of initials) if (letter > last) return letter;
  return 'a';
}
`,
    },
  ],
  mistakes: [
    { title: 'Comparing with < instead of <=', text: 'With `<` the search ends at the first equal letter, and the same group would set the tables twice. Equal letters belong to the part that is over.', wrong: 'Takes an equal letter', shows: { initials: 'bbdfffkt', last: 'f' } },
    { title: 'No place for “nothing comes later”', text: 'If `hi` begins at the last letter, the search can never say that the list has run out, and it hands back the last letter, later or not. Begin with `hi = n`.', wrong: 'Ends at the last letter', shows: { initials: 'ceggr', last: 'r' } },
    { title: 'Searching for the letter itself', text: 'The letter of yesterday need not be in the list. Then there is no place whose neighbour you could take. Ask for the first later letter, and it does not matter.', wrong: 'Takes the neighbour of the letter itself', shows: { initials: 'adhpw', last: 'e' } },
    { title: 'Dropping the middle on the way left', text: 'A middle letter that comes later may be the very one you look for. So set `hi = middle`, not `middle - 1`, as long as the loop runs while `lo < hi`.', wrong: 'Drops the middle when it goes left', shows: { initials: 'adhpw', last: 'f' } },
  ],
  questions: [
    { q: 'What is the difference between lower bound and upper bound?', a: 'The lower bound is the first entry that is not smaller than the value, the upper bound the first one that is larger. They differ only when the value is in the list. In the code it is one sign: `<` for the first, `<=` for the second.' },
    { q: 'Why is the remainder enough for the ring?', a: 'The search ends somewhere from 0 to n. The remainder by n leaves 0 to n − 1 as they are and turns n into 0. So no extra case is needed, and the code never reads behind the list.' },
    { q: 'Is there a function for this in the libraries?', a: 'Yes. Python has `bisect_right`, C++ has `upper_bound`. Both give the place, and you take the remainder yourself. Java’s `Arrays.binarySearch` stops at any equal entry, so it does not fit here directly.' },
    { q: 'There are only 26 letters. Can it be done without searching?', a: 'For many questions, yes. Go once through the list, write down which letters occur, and prepare the answer for each of the 26. Every question is then a single look into this table.' },
  ],
  related: ['where-would-it-be-inserted', 'first-and-last-place-of-a-value', 'next-larger-value-in-a-search-tree'],
}
