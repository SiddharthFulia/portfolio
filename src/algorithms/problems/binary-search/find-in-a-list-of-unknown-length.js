const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const questions = (n) => (n === 1 ? '1 question' : `${n} questions`)
const NOTHING = 'none'
// What the archive answers, and a picture of what is known so far
function archive(binders) {
  const asked = new Map(), ask = (place) => { asked.set(place, binders[place] ?? NOTHING); return binders[place] ?? Infinity }
  return { asked, ask }
}
const says = (binders, place) => (place < binders.length ? `At place ${place} stands ${binders[place]}` : `Place ${place} is empty`)

export default {
  rank: 722,
  title: 'Find a number in a list of unknown length',
  known: ['exponential search', 'galloping search'],
  also: ['search in a sorted array of unknown size', 'search in an infinite sorted list', 'doubling search', 'unbounded binary search'],
  level: 'medium',
  tags: ['binary search'],
  topics: ['searching'],
  about: 'Nobody can tell where the sorted list ends, so there is no middle to begin with. Double the reach until it is too far, then halve.',

  task: [
    'In the cellar of an archive the binders stand in one long row, sorted by their numbers. You may not go down. You send a note with a place by tube mail, and back comes the number of the binder that stands there, or an empty tube if the row does not reach that far. Nobody knows how long the row is.',
    'Return the place at which the binder `wanted` stands, counted from 0, or -1 if it is not there. Each question takes time, so ask few of them. In the tests the row is an ordinary list `binders`. Act as if you did not know its length: use it only to answer whether a place is behind the end.',
  ],
  call: {
    name: 'placeOfBinder',
    takes: {
      binders: { type: 'int[]', label: 'Binders in the cellar', min: 0, max: 1000000000, least: 0, upTo: 100000, most: 24 },
      wanted: { type: 'int', label: 'Binder you want', min: 0, max: 1000000000 },
    },
    gives: 'int',
    valid: ({ binders }) => binders.some((x, i) => i && binders[i - 1] >= x) ? 'Binders in the cellar: the numbers have to rise, and none may be there twice.' : undefined,
  },
  examples: [
    { in: { binders: [3, 7, 8, 12, 15, 21, 24, 30, 33, 41, 46, 52], wanted: 46 }, out: 10, why: 'Binder 46 stands at place 10. The row ends one place later, but nobody told you that.' },
    { in: { binders: [5, 9, 14], wanted: 11 }, out: -1, why: 'Between 9 and 14 there is no binder 11.' },
    { in: { binders: [6, 10, 11, 17, 25], wanted: 6 }, out: 0, why: 'The very first binder is the right one. Places are counted from 0.' },
  ],
  limits: [
    { is: '0 to 100,000 binders', so: 'With 34 questions you find every binder of the longest row, and you never learn how long it was.' },
    { is: 'Numbers from 0 to 1,000,000,000', so: 'They leave gaps of any size. So the number you want does not tell at which place to look.' },
  ],
  hints: [
    'To halve, you need a place that is certainly too far. What can you ask to find one, without a clue where the row ends?',
    'An empty tube is an answer too. If a place is behind the end, what does that say about the binder you want?',
    'If place 8 is not far enough, try 16 and not 9. In the end the binder lies in the last jump. How long is this jump, compared with the way before it?',
  ],
  asks: {
    views: { answers: { type: 'map', label: 'answers: place and number' } },
    *steps({ wanted }) {
      const draw = (say, pairs, tone = {}, vars = {}) => ({ say, vars: { wanted, ...vars }, answers: { pairs, tone } })
      yield draw('You want to know where binder 46 stands. You cannot see the row, you can only ask for single places.', [])
      yield draw('You send the note “place 3” down, and 12 comes back. That is the number of the binder there.', [[3, 12]], { now: [3] })
      yield draw('For place 5 you get 21. The numbers rise along the row, so the binder you want stands further on.', [[3, 12], [5, 21]], { now: [5] })
      yield draw('For place 40 the tube comes back empty: the row is not that long. Where it ends, nobody says.', [[3, 12], [5, 21], [40, NOTHING]], { bad: [40] })
      yield draw('At place 10 stands 46. The place is asked for: return 10. If 46 were not there, return -1.', [[3, 12], [5, 21], [40, NOTHING], [10, 46]], { good: [10] }, { answer: 10 })
    },
  },
  hidden: [
    { name: 'An empty cellar', in: { binders: [], wanted: 5 }, breaks: 'Code that names the place where the binder should stand if it is missing.', catches: ['Names the place where the binder should stand if it is missing'] },
    { name: 'One binder, the right one', in: { binders: [4], wanted: 4 }, breaks: 'Code that never asks for place 0.', catches: ['Never asks for place 0'] },
    { name: 'One binder, a smaller one is wanted', in: { binders: [4], wanted: 1 }, breaks: 'Code that names the place where the binder should stand if it is missing.', catches: ['Names the place where the binder should stand if it is missing'] },
    { name: 'Larger than all binders', in: { binders: [2, 4, 6, 8, 10], wanted: 99 }, breaks: 'Code that names the place where the binder should stand if it is missing.', catches: ['Names the place where the binder should stand if it is missing'] },
    { name: 'Smaller than all binders', in: { binders: [20, 24, 26, 28], wanted: 7 }, breaks: 'Code that names the place where the binder should stand if it is missing.', catches: ['Names the place where the binder should stand if it is missing'] },
    { name: 'Exactly where the reach stops', in: { binders: [1, 3, 5, 7, 9, 11, 13, 15, 17, 19], wanted: 17 }, breaks: 'Code that leaves out the place where the doubling stopped.', catches: ['Leaves out the place where the doubling stopped'] },
    { name: 'Right behind a place that was asked', in: { binders: [1, 3, 5, 7, 9, 11, 13, 15, 17, 19], wanted: 11 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'The last binder', in: { binders: [2, 3, 5, 8, 13, 21], wanted: 21 }, breaks: 'Code that takes an empty tube for a number that is too small.', catches: ['Takes an empty tube for a number that is too small'] },
    { name: 'A gap where it should be', in: { binders: [10, 20, 30, 40, 50, 60, 70, 80, 90], wanted: 65 }, breaks: 'Code that names the place where the binder should stand if it is missing.', catches: ['Names the place where the binder should stand if it is missing'] },
    { name: 'Smallest and largest number', in: { binders: [0, 1000000000], wanted: 1000000000 }, breaks: 'Code that leaves out the place where the doubling stopped.', catches: ['Leaves out the place where the doubling stopped'] },
    { name: 'Number 0 stands at the front', in: { binders: [0, 3, 8], wanted: 0 }, breaks: 'Code that begins to double at place 1 and never looks at place 0.', catches: ['Never asks for place 0'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Code that names the place where the binder should stand if it is missing.', catches: ['Names the place where the binder should stand if it is missing'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Code that takes an empty tube for a number that is too small.', catches: ['Takes an empty tube for a number that is too small'] },
  ],
  random(r, n = r.int(0, 24)) {
    const binders = []
    let x = r.int(0, 5)
    for (let i = 0; i < n; i++) { binders.push(x); x += r.int(1, n > 24 ? 9000 : 4) }
    return { binders, wanted: n && r.chance(0.75) ? r.pick(binders) : r.int(0, x + 3) }
  },
  worst: (n) => ({ binders: range(0, n).map((i) => 3 * i + 1), wanted: 3 * (n - 1) + 1 }),

  approaches: [
    {
      id: 'place-after-place',
      name: 'Ask for one place after the other',
      time: 'O(n)', space: 'O(1)',
      cost: 'If the binder stands at place p, this takes p + 1 questions. In the worst case it is the last of n.',
      idea: [
        'Ask for place 0, then for place 1, and so on. The numbers rise. So if a larger number comes back before you have met the wanted one, it is not in the row, and you can stop.',
        'The end of the row needs no rule of its own. If the empty tube counts as a number larger than all others, it stops the walk as well.',
      ],
      right: 'Every place is asked for in order, so the binder cannot be passed without being noticed. Behind the first larger number only larger ones follow, so stopping there misses nothing.',
      use: 'When the binder is known to stand near the front, or when the row can only be read from start to end, like a tape.',
      views: { row: { type: 'line', label: 'the places asked so far' }, answers: { type: 'map', label: 'answers: place and number' } },
      *steps({ binders, wanted }) {
        const { asked, ask } = archive(binders), end = Math.max(1, binders.findIndex((x) => x >= wanted) < 0 ? binders.length : binders.findIndex((x) => x >= wanted))
        const draw = (at, say, vars, tone, places = {}) => ({ at, say, vars: { wanted, ...vars }, row: { from: 0, to: end, points: [...asked.keys()], at: places, tone }, answers: { pairs: [...asked], tone } })
        yield draw('begin', `Look for binder ${wanted}. Nothing is known of the row, so begin at its front, with place 0.`, {}, {})
        for (let place = 0; ; place++) {
          const number = ask(place), old = range(0, place)
          if (number < wanted) { yield draw('next', `${says(binders, place)}, less than ${wanted}. So the binder can only stand further on.`, { place }, { gone: old, now: [place] }, { place }); continue }
          const hit = number === wanted
          yield draw(hit ? 'found' : 'none', hit ? `${says(binders, place)}. That took ${questions(place + 1)}. The answer is ${place}.` : `${says(binders, place)}. ${number === Infinity ? 'The row is over' : `From here on all numbers are larger than ${wanted}`}, so the answer is -1.`, { place }, { gone: old, [hit ? 'good' : 'bad']: [place] }, { place })
          return hit ? place : -1
        }
      },
      code: {
        python: `
def place_of_binder(binders, wanted):
    place, number = 0, ask(binders, 0)        #@ begin
    while number < wanted:
        place += 1                            #@ next
        number = ask(binders, place)          #@ next
    if number == wanted:
        return place                          #@ found
    return -1                                 #@ none

def ask(binders, place):
    # Behind the end: larger than every number
    return binders[place] if place < len(binders) else float("inf")
`,
        js: `
function placeOfBinder(binders, wanted) {
  let place = 0, number = ask(binders, 0);    //@ begin
  while (number < wanted) {
    place++;                                  //@ next
    number = ask(binders, place);             //@ next
  }
  if (number === wanted) return place;        //@ found
  return -1;                                  //@ none
}

function ask(binders, place) {
  // Behind the end: larger than every number
  return place < binders.length ? binders[place] : Infinity;
}
`,
        java: `
class Solution {
  static int placeOfBinder(int[] binders, int wanted) {
    int place = 0, number = ask(binders, 0);  //@ begin
    while (number < wanted) {
      place++;                                //@ next
      number = ask(binders, place);           //@ next
    }
    if (number == wanted) return place;       //@ found
    return -1;                                //@ none
  }

  static int ask(int[] binders, int place) {
    // Behind the end: larger than every number
    return place < binders.length ? binders[place] : Integer.MAX_VALUE;
  }
}
`,
        cpp: `
#include <climits>
#include <vector>
using namespace std;

int ask(const vector<int>& binders, int place) {
  // Behind the end: larger than every number
  return place < (int)binders.size() ? binders[place] : INT_MAX;
}

int placeOfBinder(const vector<int>& binders, int wanted) {
  int place = 0, number = ask(binders, 0);    //@ begin
  while (number < wanted) {
    place++;                                  //@ next
    number = ask(binders, place);             //@ next
  }
  if (number == wanted) return place;         //@ found
  return -1;                                  //@ none
}
`,
      },
    },
    {
      id: 'find-the-end-first',
      name: 'Find the end first, then halve as usual',
      time: 'O(log n)', space: 'O(1)',
      cost: 'Three rounds of about log n questions each: double until the row is over, halve to find its end, halve again to find the binder. For 100,000 binders that is about 50 questions.',
      idea: [
        'Halving needs a beginning and an end. The end is unknown, so look for it first: ask for the places 1, 2, 4, 8 and so on, until the tube comes back empty.',
        'Now the end lies between the last place with a binder and the first empty one. Halve this stretch until you know the length. After that the row is an ordinary sorted list, and you search in it as always.',
      ],
      right: 'Binders stand without gaps, so all places before the end are taken and all behind it are empty. That is a question with first yes and then no, and halving finds the border. With the length known, the usual search does not miss a binder.',
      use: 'When you will look for many binders in the same row. The length is found once, and every later search costs only one round.',
      views: { row: { type: 'line', label: 'the places asked so far' }, answers: { type: 'map', label: 'answers: place and number' } },
      *steps({ binders, wanted }) {
        const { asked, ask } = archive(binders)
        let far = 1
        while (far < binders.length) far *= 2
        const draw = (at, say, vars, tone, places = {}, open) => ({ at, say, vars: { wanted, ...vars }, row: { from: 0, to: far, points: [...asked.keys()], at: places, tone, span: open ? { open } : {} }, answers: { pairs: [...asked], tone } })
        const others = (place) => [...asked.keys()].filter((x) => x !== place)
        let lo = -1, hi = 1
        yield draw('begin', `Look for binder ${wanted}. To halve the row you would have to know its end. So look for the end first.`, {}, {})
        while (ask(hi) !== Infinity) {
          const was = hi
          lo = hi
          hi *= 2
          yield draw('double', `${says(binders, was)}. ${binders[was] === wanted ? 'That is the one we want, but this round only looks for the end. The row goes' : was === 1 ? `Which number it is does not matter yet. The row goes` : 'The row goes'} on, so ask twice as far: ${hi}.`, { lo, hi }, { gone: others(was), now: [was] }, { place: was })
        }
        yield draw('over', `${says(binders, hi)}. So the end lies ${lo < 0 ? 'before it' : `between ${lo} and ${hi}`}.`, { lo, hi }, { gone: others(hi), bad: [hi] }, { place: hi })
        while (hi - lo > 1) {
          const middle = (lo + hi) >> 1, there = ask(middle) !== Infinity
          if (there) lo = middle; else hi = middle
          yield draw(there ? 'there' : 'empty', `${says(binders, middle)}. ${binders[middle] === wanted ? 'That is the one we want, but this round only looks for the end. It comes later' : there ? 'The end comes later' : 'The end comes before it'}: ${there ? `lo = ${lo}` : `hi = ${hi}`}.`, { lo, hi, middle }, { gone: others(middle), [there ? 'now' : 'bad']: [middle] }, { middle })
        }
        const n = hi
        lo = 0
        hi = n - 1
        yield draw('length', `Place ${n} is the first empty one, so the row has ${n}. That took ${questions(asked.size)}. Only now the search for ${wanted} starts.`, { lo, hi }, { gone: [...asked.keys()] }, {}, n ? [0, n - 1] : undefined)
        while (lo <= hi) {
          const middle = (lo + hi) >> 1, number = ask(middle), was = [lo, hi]
          if (number === wanted) { yield draw('found', `${says(binders, middle)}. The answer is ${middle}.`, { lo, hi, middle }, { gone: others(middle), good: [middle] }, { middle }, was); return middle }
          const less = number < wanted
          if (less) lo = middle + 1; else hi = middle - 1
          yield draw(less ? 'right' : 'left', `${says(binders, middle)}, too ${less ? 'small' : 'large'}. ${lo > hi ? 'No place is left.' : `Go on with the places ${lo} to ${hi}.`}`, { lo, hi, middle }, { gone: others(middle), now: [middle] }, { middle }, was)
        }
        yield draw('none', `No place is left where ${wanted} could stand. The answer is -1.`, {}, { gone: [...asked.keys()] })
        return -1
      },
      code: {
        python: `
def place_of_binder(binders, wanted):
    lo, hi = -1, 1                            #@ begin
    while ask(binders, hi) != NOTHING:
        lo, hi = hi, 2 * hi                   #@ double
    while hi - lo > 1:                        #@ over
        middle = (lo + hi) // 2
        if ask(binders, middle) != NOTHING:
            lo = middle                       #@ there
        else:
            hi = middle                       #@ empty
    lo, hi = 0, hi - 1                        #@ length
    while lo <= hi:
        middle = (lo + hi) // 2
        number = ask(binders, middle)
        if number == wanted:
            return middle                     #@ found
        if number < wanted:
            lo = middle + 1                   #@ right
        else:
            hi = middle - 1                   #@ left
    return -1                                 #@ none

NOTHING = float("inf")

def ask(binders, place):
    return binders[place] if place < len(binders) else NOTHING
`,
        js: `
function placeOfBinder(binders, wanted) {
  let lo = -1, hi = 1;                        //@ begin
  while (ask(binders, hi) !== NOTHING) {
    lo = hi;                                  //@ double
    hi = 2 * hi;                              //@ double
  }
  while (hi - lo > 1) {                       //@ over
    const middle = (lo + hi) >> 1;
    if (ask(binders, middle) !== NOTHING) lo = middle;   //@ there
    else hi = middle;                         //@ empty
  }
  lo = 0;                                     //@ length
  hi = hi - 1;                                //@ length
  while (lo <= hi) {
    const middle = (lo + hi) >> 1;
    const number = ask(binders, middle);
    if (number === wanted) return middle;     //@ found
    if (number < wanted) lo = middle + 1;     //@ right
    else hi = middle - 1;                     //@ left
  }
  return -1;                                  //@ none
}

const NOTHING = Infinity;

function ask(binders, place) {
  return place < binders.length ? binders[place] : NOTHING;
}
`,
        java: `
class Solution {
  static final int NOTHING = Integer.MAX_VALUE;

  static int placeOfBinder(int[] binders, int wanted) {
    int lo = -1, hi = 1;                      //@ begin
    while (ask(binders, hi) != NOTHING) {
      lo = hi;                                //@ double
      hi = 2 * hi;                            //@ double
    }
    while (hi - lo > 1) {                     //@ over
      int middle = (lo + hi) / 2;
      if (ask(binders, middle) != NOTHING) lo = middle;   //@ there
      else hi = middle;                       //@ empty
    }
    lo = 0;                                   //@ length
    hi = hi - 1;                              //@ length
    while (lo <= hi) {
      int middle = (lo + hi) / 2;
      int number = ask(binders, middle);
      if (number == wanted) return middle;    //@ found
      if (number < wanted) lo = middle + 1;   //@ right
      else hi = middle - 1;                   //@ left
    }
    return -1;                                //@ none
  }

  static int ask(int[] binders, int place) {
    return place < binders.length ? binders[place] : NOTHING;
  }
}
`,
        cpp: `
#include <climits>
#include <vector>
using namespace std;

const int NOTHING = INT_MAX;

int ask(const vector<int>& binders, int place) {
  return place < (int)binders.size() ? binders[place] : NOTHING;
}

int placeOfBinder(const vector<int>& binders, int wanted) {
  int lo = -1, hi = 1;                        //@ begin
  while (ask(binders, hi) != NOTHING) {
    lo = hi;                                  //@ double
    hi = 2 * hi;                              //@ double
  }
  while (hi - lo > 1) {                       //@ over
    int middle = (lo + hi) / 2;
    if (ask(binders, middle) != NOTHING) lo = middle;   //@ there
    else hi = middle;                         //@ empty
  }
  lo = 0;                                     //@ length
  hi = hi - 1;                                //@ length
  while (lo <= hi) {
    int middle = (lo + hi) / 2;
    int number = ask(binders, middle);
    if (number == wanted) return middle;      //@ found
    if (number < wanted) lo = middle + 1;     //@ right
    else hi = middle - 1;                     //@ left
  }
  return -1;                                  //@ none
}
`,
      },
    },
    {
      id: 'double-then-halve',
      name: 'Double the reach, then halve',
      time: 'O(log p)', space: 'O(1)', growth: false,
      cost: 'p is the place of the binder. About log p questions until the reach is too far, about as many to halve the last jump. If you knew the length, one of the two rounds would do: so it is at most about twice as many.',
      idea: [
        'You do not need the end of the row. You only need some place that is not before the binder you want. So ask for the places 1, 2, 4, 8 and so on, until a number comes back that is not smaller than the wanted one, or an empty tube. Both mean the same: far enough.',
        'The place before the last jump was too early, the place after it is far enough. So the binder stands in this jump. Halve it as usual, and treat an empty tube as a number that is too large.',
      ],
      right: 'The numbers rise, and behind the end there is only “too large”. So one answer decides about all places on one side, no matter where the row ends. After doubling, everything up to the last place but one is too small, and the binder cannot stand behind the last one. The jump between them is no longer than the way before it, so halving it takes no more questions than the doubling did.',
      use: 'Whenever the end is unknown or far away: files that are still growing, numbers without an upper limit, long lists in which the wanted place is probably near the front.',
      views: { row: { type: 'line', label: 'the places asked so far' }, answers: { type: 'map', label: 'answers: place and number' } },
      *steps({ binders, wanted }) {
        const { asked, ask } = archive(binders)
        let far = 1
        while (far < binders.length && binders[far] < wanted) far *= 2
        const draw = (at, say, vars, tone, places = {}, open) => ({ at, say, vars: { wanted, ...vars }, row: { from: 0, to: far, points: [...asked.keys()], at: places, tone, span: open ? { open } : {} }, answers: { pairs: [...asked], tone } })
        const others = (place) => [...asked.keys()].filter((x) => x !== place)
        let lo = 0, hi = 1
        yield draw('begin', `Look for binder ${wanted}. Nobody knows the end, so there is no middle. Start with a small reach and ask for place 1.`, { lo, hi }, {}, { hi })
        while (ask(hi) < wanted) {
          const was = hi
          lo = hi + 1
          hi *= 2
          yield draw('double', `${says(binders, was)}, less than ${wanted}. All places up to ${was} are out: lo = ${lo}. Ask twice as far, for place ${hi}.`, { lo, hi }, { gone: others(was), now: [was] }, { place: was })
        }
        yield draw('far', `${says(binders, hi)}. ${binders[hi] === undefined ? 'That is no dead end: it says “too far”' : binders[hi] === wanted ? 'That is far enough' : `That is more than ${wanted}, so far enough`}. The binder can only stand at the places ${lo} to ${hi}.`, { lo, hi }, { gone: others(hi), [binders[hi] === wanted ? 'now' : 'bad']: [hi] }, { hi }, [lo, hi])
        while (lo <= hi) {
          const middle = (lo + hi) >> 1, number = ask(middle), was = [lo, hi]
          if (number === wanted) { yield draw('found', `${says(binders, middle)}, after ${questions(asked.size)}. The answer is ${middle}. Where the row ends, you still do not know.`, { lo, hi, middle }, { gone: others(middle), good: [middle] }, { middle }, was); return middle }
          const less = number < wanted
          if (less) lo = middle + 1; else hi = middle - 1
          yield draw(less ? 'right' : 'left', `Halve ${was[0]} to ${was[1]}. ${says(binders, middle)}${number === Infinity ? '' : `, too ${less ? 'small' : 'large'}`}. ${lo > hi ? 'No place is left.' : lo === hi ? `Only place ${lo} is left.` : `Go on with ${lo} to ${hi}.`}`, { lo, hi, middle }, { gone: others(middle), [less ? 'now' : 'bad']: [middle] }, { middle }, was)
        }
        yield draw('none', `No place is left where ${wanted} could stand. The answer is -1, after ${questions(asked.size)}.`, { lo, hi }, { gone: [...asked.keys()] })
        return -1
      },
      code: {
        python: `
def place_of_binder(binders, wanted):
    lo, hi = 0, 1                             #@ begin
    while ask(binders, hi) < wanted:
        lo, hi = hi + 1, 2 * hi               #@ double
    while lo <= hi:                           #@ far
        middle = (lo + hi) // 2
        number = ask(binders, middle)
        if number == wanted:
            return middle                     #@ found
        if number < wanted:
            lo = middle + 1                   #@ right
        else:
            hi = middle - 1                   #@ left
    return -1                                 #@ none

def ask(binders, place):
    # Behind the end: larger than every number
    return binders[place] if place < len(binders) else float("inf")
`,
        js: `
function placeOfBinder(binders, wanted) {
  let lo = 0, hi = 1;                         //@ begin
  while (ask(binders, hi) < wanted) {
    lo = hi + 1;                              //@ double
    hi = 2 * hi;                              //@ double
  }
  while (lo <= hi) {                          //@ far
    const middle = Math.floor((lo + hi) / 2);
    const number = ask(binders, middle);
    if (number === wanted) return middle;     //@ found
    if (number < wanted) lo = middle + 1;     //@ right
    else hi = middle - 1;                     //@ left
  }
  return -1;                                  //@ none
}

function ask(binders, place) {
  // Behind the end: larger than every number
  return place < binders.length ? binders[place] : Infinity;
}
`,
        java: `
class Solution {
  static int placeOfBinder(int[] binders, int wanted) {
    int lo = 0, hi = 1;                       //@ begin
    while (ask(binders, hi) < wanted) {
      lo = hi + 1;                            //@ double
      hi = 2 * hi;                            //@ double
    }
    while (lo <= hi) {                        //@ far
      int middle = lo + (hi - lo) / 2;
      int number = ask(binders, middle);
      if (number == wanted) return middle;    //@ found
      if (number < wanted) lo = middle + 1;   //@ right
      else hi = middle - 1;                   //@ left
    }
    return -1;                                //@ none
  }

  static int ask(int[] binders, int place) {
    // Behind the end: larger than every number
    return place < binders.length ? binders[place] : Integer.MAX_VALUE;
  }
}
`,
        cpp: `
#include <climits>
#include <vector>
using namespace std;

int ask(const vector<int>& binders, int place) {
  // Behind the end: larger than every number
  return place < (int)binders.size() ? binders[place] : INT_MAX;
}

int placeOfBinder(const vector<int>& binders, int wanted) {
  int lo = 0, hi = 1;                         //@ begin
  while (ask(binders, hi) < wanted) {
    lo = hi + 1;                              //@ double
    hi = 2 * hi;                              //@ double
  }
  while (lo <= hi) {                          //@ far
    int middle = lo + (hi - lo) / 2;
    int number = ask(binders, middle);
    if (number == wanted) return middle;      //@ found
    if (number < wanted) lo = middle + 1;     //@ right
    else hi = middle - 1;                     //@ left
  }
  return -1;                                  //@ none
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes an empty tube for a number that is too small',
      js: `
function placeOfBinder(binders, wanted) {
  let lo = 0, hi = 1;
  while (binders[hi] < wanted) {
    lo = hi + 1;
    hi = 2 * hi;
  }
  while (lo <= hi) {
    const middle = (lo + hi) >> 1, number = binders[middle] ?? -1;
    if (number === wanted) return middle;
    if (number < wanted) lo = middle + 1;
    else hi = middle - 1;
  }
  return -1;
}
`,
    },
    {
      name: 'Never asks for place 0',
      js: `
function placeOfBinder(binders, wanted) {
  const ask = (place) => binders[place] ?? Infinity;
  let lo = 1, hi = 1;
  while (ask(hi) < wanted) {
    lo = hi + 1;
    hi = 2 * hi;
  }
  while (lo <= hi) {
    const middle = (lo + hi) >> 1;
    if (ask(middle) === wanted) return middle;
    if (ask(middle) < wanted) lo = middle + 1;
    else hi = middle - 1;
  }
  return -1;
}
`,
    },
    {
      name: 'Leaves out the place where the doubling stopped',
      js: `
function placeOfBinder(binders, wanted) {
  const ask = (place) => binders[place] ?? Infinity;
  let lo = 0, hi = 1;
  while (ask(hi) < wanted) {
    lo = hi + 1;
    hi = 2 * hi;
  }
  hi = hi - 1;
  while (lo <= hi) {
    const middle = (lo + hi) >> 1;
    if (ask(middle) === wanted) return middle;
    if (ask(middle) < wanted) lo = middle + 1;
    else hi = middle - 1;
  }
  return -1;
}
`,
    },
    {
      name: 'Names the place where the binder should stand if it is missing',
      js: `
function placeOfBinder(binders, wanted) {
  let place = 0;
  while (place < binders.length && binders[place] < wanted) place++;
  return place;
}
`,
    },
  ],
  mistakes: [
    { title: 'Misreading the empty tube', text: 'Behind the end stands nothing, and nothing looks like 0 or like “too small”. But the search has to go back from there, not further on. So let `ask` return a number that is larger than all others.', wrong: 'Takes an empty tube for a number that is too small', shows: { binders: [2, 4, 6, 8, 10, 12], wanted: 12 } },
    { title: 'Forgetting place 0', text: 'Doubling cannot begin with 0, for twice 0 is 0 again. It begins with 1, so nobody has asked for place 0 yet. That is why `lo` starts at 0.', wrong: 'Never asks for place 0', shows: { binders: [6, 10, 11], wanted: 6 } },
    { title: 'Throwing away the last place that was asked', text: 'The doubling stops at a number that is not smaller than the wanted one. It can be the wanted one itself. So `hi` belongs to the stretch that is halved.', wrong: 'Leaves out the place where the doubling stopped', shows: { binders: [1, 5, 9, 12, 20], wanted: 20 } },
    { title: 'Doubling for ever', text: 'If the wanted number is larger than all others, only the empty tube ends the doubling. Without a rule for places behind the end, the loop would run on without a limit.' },
  ],
  questions: [
    { q: 'How many more questions does it cost not to know the end?', a: 'About twice as many, never more than that plus one. For the last of 100,000 binders it is 34 questions. With the length known, 17 would do.' },
    { q: 'Can it be faster than normal halving?', a: 'Yes, if the binder stands near the front. At place 5 it is found with 6 questions, however long the row is. Halving a row of 100,000 takes 14 for the same binder.' },
    { q: 'Why double, and not take steps of 100?', a: 'With steps of the same size, a place far away takes as many steps as before, only divided by 100. Doubling covers a million places with 21 questions, and a billion with 31.' },
    { q: 'Would tripling be better?', a: 'You reach the far end with fewer jumps, but the last jump is longer and costs more to halve. In total hardly anything changes. Doubling is easy to remember and cannot overshoot by more than twice the place.' },
    { q: 'What is different from a search in a list whose length is known?', a: 'There halving can begin at once, and doubling is only one way among others. Here halving cannot even begin without it.' },
  ],
  related: ['first-yes-after-all-the-nos', 'find-a-number-in-a-sorted-list', 'where-would-it-be-inserted'],
}
