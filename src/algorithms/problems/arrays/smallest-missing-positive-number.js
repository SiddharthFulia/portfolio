const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)

export default {
  rank: 184,
  title: 'Smallest missing positive number',
  also: ['first missing positive', 'smallest positive number not in an array', 'cyclic sort', 'mex'],
  level: 'hard',
  sections: ['hashing'],
  tags: ['hash set', 'cycle finding'],
  topics: ['arrays', 'hash-tables'],
  about: 'Find the smallest whole number from 1 upwards that does not occur in an unsorted list.',

  task: [
    'A bicycle workshop ties a numbered tag to every bicycle. The numbers now in use were typed into a list, not in order and with mistakes: some are 0 or negative, some are far too large, some stand there twice.',
    'The next bicycle gets the smallest number from 1 upwards that is not in the list `tags`. Return this number.',
    'The list is not needed afterwards, so you may change its order. Can you do it in linear time and without a second list or a set?',
  ],
  call: {
    name: 'smallestFree',
    takes: { tags: { type: 'int[]', label: 'Numbers in use', min: -1000000000, max: 1000000000, least: 1, upTo: 200000, most: 8 } },
    gives: 'int',
  },
  examples: [
    { in: { tags: [3, 7, -1, 1, 4, 3, 2, 12] }, out: 5, why: '1, 2, 3 and 4 are in the list, the 3 even twice. 5 is not. That 7 and 12 are taken as well does not matter.' },
    { in: { tags: [6, 8, 7] }, out: 1, why: 'Counting begins at 1, not at the smallest number in the list. 1 is free.' },
    { in: { tags: [2, 1, 3] }, out: 4, why: 'No gap up to 3, so the next number is one more than the list is long.' },
    { in: { tags: [0, -5] }, out: 1, why: '0 and negative numbers are typing mistakes. The first tag is a 1.' },
  ],
  limits: [
    { is: '1 to 200,000 numbers', so: 'Searching the whole list again for 1, for 2, for 3 can take 20 billion comparisons.' },
    { is: 'Each number between -1,000,000,000 and 1,000,000,000', so: 'One box for every possible number would need a billion boxes. Most of these numbers cannot matter.' },
  ],
  hints: [
    'How large can the answer be at most, if the list has 5 entries? Try to make it as large as possible.',
    'With n entries the answer lies between 1 and n + 1. So all numbers outside of 1 to n can be ignored. What does that say about the memory you need?',
    'There are n places in the list and n numbers that matter. What if each of them stood at a place that belongs to it alone?',
  ],
  asks: {
    views: { tags: { type: 'row', label: 'tags: numbers in use', index: false } },
    *steps({ tags }) {
      const draw = (say, tone = {}) => ({ say, tags: { cells: tags, tone } })
      yield draw('You get the numbers in use, eight entries in no order.')
      yield draw('−1 can be no tag, the numbers begin at 1. Such an entry is of no interest.', { bad: [2] })
      yield draw('The 3 is there twice. It is taken, once or twice makes no difference.', { pair: [0, 5] })
      yield draw('1, 2, 3 and 4 are all in use.', { good: [3, 6, 0, 4] })
      yield draw('5 is nowhere in the list, so 5 is the answer. 6 is free too, but it is larger.', { good: [3, 6, 0, 4] })
    },
  },
  hidden: [
    { name: 'A single 1', in: { tags: [1] }, breaks: 'Code that looks for a gap only up to the length of the list. The 1 is taken, so the answer lies one behind it.', catches: ['Forgets that nothing may be missing from 1 to n'] },
    { name: 'A single 2', in: { tags: [2] }, breaks: 'Counting on from the smallest number in the list. That is the 2 here, and the 1 before it is still free.', catches: ['Counts on from the smallest number in the list'] },
    { name: 'The same tag four times', in: { tags: [1, 1, 1, 1] }, breaks: 'A loop that swaps until the right number has come. Every swap brings another 1, so it never ends.' },
    { name: 'A double before the 3', in: { tags: [3, 2, 1, 2] }, breaks: 'Sorting, then comparing each place with its number. The second 2 stands where the 3 is expected, and the 3 comes right behind it.', catches: ['Sorts and stumbles over a number that is there twice'] },
    { name: 'Doubles on both sides of a gap', in: { tags: [5, 1, 2, 5, 1, 4] }, breaks: 'Code that takes the second 1 for a gap, or that counts how many different numbers there are. The gap is at 3.', catches: ['Sorts and stumbles over a number that is there twice'] },
    { name: 'A 1 that comes in late', in: { tags: [6, 3, 1] }, breaks: 'One swap for each place. The 3 goes home and brings the 1 in, but the home of the 1 lies further left, where the walk has been already.', catches: ['Swaps only once at each place'] },
    { name: 'Largest and smallest numbers', in: { tags: [1000000000, 1, -1000000000, 1000000000, 2] }, breaks: 'One box for every number up to the largest. A billion boxes are too many, and a negative number has no box at all.' },
    { name: 'Largest size, backwards', size: 200000, make: 'worst', breaks: 'Searching the list again for every number. The 1 stands at the very end, and all 200,000 numbers are taken.', catches: ['ask-one-by-one', 'Forgets that nothing may be missing from 1 to n'] },
    { name: 'Largest size, one big circle', size: 200000, make: (r, n) => ({ tags: range(0, n).map((i) => (i + 1) % n + 1) }), breaks: 'Sending the numbers home by recursion. Each one pushes out the next, 200,000 calls deep, and the stack does not hold that many.', catches: ['ask-one-by-one', 'Swaps only once at each place', 'Forgets that nothing may be missing from 1 to n'] },
    { name: 'Largest size, one tag twice', size: 200000, make: (r, n) => ({ tags: r.shuffle(range(1, n).concat(r.int(1, 9))) }), breaks: 'Looking for the first number that stands out after sorting. The double is among the first nine, the free number is the very last.', catches: ['ask-one-by-one', 'Sorts and stumbles over a number that is there twice'] },
  ],
  random(r, n = r.int(1, 8)) {
    const tags = r.shuffle(range(1, n + 1))
    if (r.chance(0.3)) return { tags }
    if (n <= 8 && r.chance(0.25)) return { tags: tags.map((x) => x + r.int(0, 1)) }
    const wild = n > 8 ? 1000000000 : 12, from = r.chance(0.5) ? 0 : n >> 1
    return { tags: tags.map((x) => (x > from && r.chance(0.35) ? (r.chance(0.4) ? r.pick(tags) : r.int(-2, wild)) : x)) }
  },
  worst: (n) => ({ tags: range(0, n).map((i) => n - i) }),

  approaches: [
    {
      id: 'ask-one-by-one',
      name: 'Look for 1, then for 2, then for 3',
      time: 'O(n²)', space: 'O(1)',
      cost: 'The answer can be n + 1, and each of the numbers before it costs a search through the list, n comparisons at most.',
      idea: [
        'Ask for the numbers in turn. Is there a 1 in the list? Then go on with 2, with 3, and so on. The first number that cannot be found is the answer.',
      ],
      right: 'The numbers are tried from 1 upwards without leaving one out. So when a search fails, all smaller numbers were found before, and that is what “smallest missing” means. It has to end, because n entries cannot hold n + 1 different numbers.',
      use: 'For short lists, up to a few thousand entries.',
      views: { tags: { type: 'row', label: 'tags' } },
      *steps({ tags }) {
        const n = tags.length, found = []
        yield { at: 'first', say: 'Tags begin at 1, so ask for 1 first.', vars: { free: 1 }, tags: { cells: tags } }
        let free = 1
        for (;;) {
          const place = tags.indexOf(free)
          if (place < 0) break
          found.push(place)
          yield { at: 'search', say: `${free} is in use, it stands at place ${place}. Ask for ${free + 1} next.`, vars: { free }, tags: { cells: tags, at: { free: place }, tone: { kept: found.slice(0, -1), now: [place] } } }
          free++
        }
        yield { at: 'free', say: `${free} is at none of the ${n} ${n === 1 ? 'place' : 'places'}, so ${free} is the smallest free number.`, vars: { free }, tags: { cells: tags, tone: { kept: found } } }
        return free
      },
      code: {
        python: `
def smallest_free(tags):
    free = 1               #@ first
    while free in tags:    #@ search
        free += 1          #@ search
    return free            #@ free
`,
        js: `
function smallestFree(tags) {
  let free = 1;                          //@ first
  while (tags.includes(free)) free++;    //@ search
  return free;                           //@ free
}
`,
        java: `
class Solution {
  static int smallestFree(int[] tags) {
    int free = 1;                          //@ first
    while (contains(tags, free)) free++;   //@ search
    return free;                           //@ free
  }

  static boolean contains(int[] tags, int wanted) {
    for (int tag : tags) {
      if (tag == wanted) return true;
    }
    return false;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int smallestFree(const vector<int>& tags) {
  int free = 1;                          //@ first
  while (find(tags.begin(), tags.end(), free) != tags.end()) {
    free++;                              //@ search
  }
  return free;                           //@ free
}
`,
      },
    },
    {
      id: 'set-of-all',
      name: 'Put all numbers into a set',
      time: 'O(n)', space: 'O(n)',
      cost: 'n numbers go into the set, and at most n + 1 questions follow. Each of them takes one step on average.',
      idea: [
        'The slow part is searching for a number. A set answers “is it there?” at once, however many numbers it holds.',
        'So put all entries into a set first. Then ask for 1, 2, 3 and so on, until the set says no.',
      ],
      right: 'The set holds the same numbers as the list, only without doubles, and doubles do not matter here. The questions come in the same order as before, so the first “no” is the smallest missing number.',
      use: 'In daily work the best choice: short, quick, and the list stays as it is.',
      views: { tags: { type: 'row', label: 'tags', index: false }, used: { type: 'set', label: 'used: the set of numbers' } },
      *steps({ tags }) {
        const n = tags.length, used = new Set()
        for (let i = 0; i < n; i++) {
          const again = used.has(tags[i])
          used.add(tags[i])
          yield { at: 'fill', say: `${i ? '' : 'A set answers at once whether a number is in it. So fill one first. '}${again ? `${tags[i]} is in the set already, nothing changes.` : `${tags[i]} goes in.`}`, vars: {}, tags: { cells: tags, at: { i }, tone: { kept: range(0, i), now: [i] } }, used: { cells: used, tone: { now: [tags[i]] } } }
        }
        let free = 1
        const found = []
        while (used.has(free)) {
          found.push(free)
          yield { at: 'ask', say: `${free === 1 ? 'Now ask the set. ' : ''}Is ${free} in it? Yes, so ${free} is taken.`, vars: { free }, tags: { cells: tags, tone: {} }, used: { cells: used, tone: { good: [...found] } } }
          free++
        }
        yield { at: 'free', say: `Is ${free} in it? No. ${free} is the smallest free number.`, vars: { free }, tags: { cells: tags, tone: {} }, used: { cells: used, tone: { good: [...found] } } }
        return free
      },
      code: {
        python: `
def smallest_free(tags):
    used = set(tags)       #@ fill
    free = 1
    while free in used:    #@ ask
        free += 1          #@ ask
    return free            #@ free
`,
        js: `
function smallestFree(tags) {
  const used = new Set(tags);        //@ fill
  let free = 1;
  while (used.has(free)) free++;     //@ ask
  return free;                       //@ free
}
`,
        java: `
import java.util.*;

class Solution {
  static int smallestFree(int[] tags) {
    Set<Integer> used = new HashSet<>();
    for (int tag : tags) used.add(tag);     //@ fill
    int free = 1;
    while (used.contains(free)) free++;     //@ ask
    return free;                            //@ free
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

int smallestFree(const vector<int>& tags) {
  unordered_set<int> used(tags.begin(), tags.end());    //@ fill
  int free = 1;
  while (used.count(free)) free++;                      //@ ask
  return free;                                          //@ free
}
`,
      },
    },
    {
      id: 'own-place',
      name: 'Send every number to its own place',
      time: 'O(n)', space: 'O(1)',
      cost: 'Every swap brings a number to its own place, and it never leaves it again. So there are at most n swaps in all, although a loop stands inside a loop.',
      idea: [
        'Only the numbers 1 to n can matter, and the list has n places. So give each of them a home: 1 belongs to place 0, 2 to place 1, and the number `v` to place `v − 1`.',
        'Go through the places. As long as the number there belongs somewhere else, swap it with the one that stands in its home. Stop when the place holds a number that has no home, is at home, or finds an equal one there already.',
        'Then walk once from the left. The first place that does not hold its own number shows which one is missing. If all are right, 1 to n are taken and n + 1 is free. This way changes the order of the list.',
      ],
      right: 'After the first part every number from 1 to n that occurs stands at home: when the loop left it, its home already held the same number, and nobody is moved out of the right home. So a place with a wrong number means that its own number occurs nowhere. The first such place gives the smallest one.',
      use: 'When memory is tight and the list may be changed. That is the usual condition when this question is called hard.',
      views: { home: { type: 'row', label: 'number that belongs here', index: false }, tags: { type: 'row', label: 'tags' } },
      *steps(input) {
        const tags = [...input.tags], n = tags.length, home = { cells: range(1, n + 1) }
        const right = () => range(0, n).filter((i) => tags[i] === i + 1)
        yield { at: 'homes', say: `The list has ${n} ${n === 1 ? 'place' : 'places'}, so the answer is at most ${n + 1}. ${n === 1 ? 'Only a 1 has a home here.' : `Each number from 1 to ${n} gets a home: place 0 is for 1, place ${n - 1} for ${n}.`}`, vars: { n }, home, tags: { cells: tags, tone: { good: right() } } }
        for (let i = 0; i < n; i++) {
          let v = tags[i]
          while (v >= 1 && v <= n && tags[v - 1] !== v) {
            const other = tags[v - 1]
            tags[i] = other
            tags[v - 1] = v
            yield { at: 'swap', say: `Place ${i} holds ${v}, which belongs to place ${v - 1}. Swap it with the ${other} there.`, vars: { n, i, v: other }, home, tags: { cells: tags, at: { i, home: v - 1 }, tone: { good: right(), now: tags[i] === i + 1 ? [] : [i] } } }
            v = tags[i]
          }
          const why = v < 1 || v > n ? `${v} has no home in this list, it stays where it is` : v === i + 1 ? `${v} is at home` : `${v} belongs to place ${v - 1}, but a ${v} is there already, so it stays`
          yield { at: 'stay', say: `Place ${i}: ${why}. ${i + 1 < n ? `On to place ${i + 1}.` : 'All places are done.'}`, vars: { n, i, v }, home, tags: { cells: tags, at: { i }, tone: { good: right(), now: v === i + 1 ? [] : [i] } } }
        }
        for (let i = 0; i < n; i++) {
          if (tags[i] !== i + 1) {
            yield { at: 'gap', say: `${i ? `The numbers up to ${i} are at home. ` : ''}Place ${i} should hold ${i + 1}, but there is ${tags[i]}. So ${i + 1} is missing.`, vars: { n, i }, home: { ...home, tone: { bad: [i] } }, tags: { cells: tags, at: { i }, tone: { good: range(0, i), bad: [i] } } }
            return i + 1
          }
        }
        yield { at: 'full', say: `Every place holds its own number, so 1 to ${n} are all taken. The answer is ${n + 1}.`, vars: { n }, home, tags: { cells: tags, tone: { good: range(0, n) } } }
        return n + 1
      },
      code: {
        python: `
def smallest_free(tags):
    n = len(tags)                          #@ homes
    for i in range(n):
        v = tags[i]                        #@ stay
        while 1 <= v <= n and tags[v - 1] != v:
            tags[i] = tags[v - 1]          #@ swap
            tags[v - 1] = v                #@ swap
            v = tags[i]                    #@ swap
    for i in range(n):
        if tags[i] != i + 1:
            return i + 1                   #@ gap
    return n + 1                           #@ full
`,
        js: `
function smallestFree(tags) {
  const n = tags.length;                          //@ homes
  for (let i = 0; i < n; i++) {
    let v = tags[i];                              //@ stay
    while (v >= 1 && v <= n && tags[v - 1] !== v) {
      tags[i] = tags[v - 1];                      //@ swap
      tags[v - 1] = v;                            //@ swap
      v = tags[i];                                //@ swap
    }
  }
  for (let i = 0; i < n; i++) {
    if (tags[i] !== i + 1) return i + 1;          //@ gap
  }
  return n + 1;                                   //@ full
}
`,
        java: `
class Solution {
  static int smallestFree(int[] tags) {
    int n = tags.length;                          //@ homes
    for (int i = 0; i < n; i++) {
      int v = tags[i];                            //@ stay
      while (v >= 1 && v <= n && tags[v - 1] != v) {
        tags[i] = tags[v - 1];                    //@ swap
        tags[v - 1] = v;                          //@ swap
        v = tags[i];                              //@ swap
      }
    }
    for (int i = 0; i < n; i++) {
      if (tags[i] != i + 1) return i + 1;         //@ gap
    }
    return n + 1;                                 //@ full
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int smallestFree(vector<int>& tags) {
  int n = tags.size();                          //@ homes
  for (int i = 0; i < n; i++) {
    int v = tags[i];                            //@ stay
    while (v >= 1 && v <= n && tags[v - 1] != v) {
      tags[i] = tags[v - 1];                    //@ swap
      tags[v - 1] = v;                          //@ swap
      v = tags[i];                              //@ swap
    }
  }
  for (int i = 0; i < n; i++) {
    if (tags[i] != i + 1) return i + 1;         //@ gap
  }
  return n + 1;                                 //@ full
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts on from the smallest number in the list',
      js: `
function smallestFree(tags) {
  const used = new Set(tags.filter((x) => x > 0));
  let free = used.size ? [...used].reduce((a, b) => Math.min(a, b)) : 1;
  while (used.has(free)) free++;
  return free;
}
`,
    },
    {
      name: 'Sorts and stumbles over a number that is there twice',
      js: `
function smallestFree(tags) {
  const sorted = tags.filter((x) => x > 0).sort((a, b) => a - b);
  for (let i = 0; i < sorted.length; i++) {
    if (sorted[i] !== i + 1) return i + 1;
  }
  return sorted.length + 1;
}
`,
    },
    {
      name: 'Swaps only once at each place',
      js: `
function smallestFree(tags) {
  const n = tags.length;
  for (let i = 0; i < n; i++) {
    const v = tags[i];
    if (v >= 1 && v <= n && tags[v - 1] !== v) {
      tags[i] = tags[v - 1];
      tags[v - 1] = v;
    }
  }
  for (let i = 0; i < n; i++) if (tags[i] !== i + 1) return i + 1;
  return n + 1;
}
`,
    },
    {
      name: 'Forgets that nothing may be missing from 1 to n',
      js: `
function smallestFree(tags) {
  const used = new Set(tags);
  for (let free = 1; free < tags.length; free++) {
    if (!used.has(free)) return free;
  }
  return tags.length;
}
`,
    },
  ],
  mistakes: [
    { title: 'Beginning at the smallest entry', text: 'The question is about all numbers from 1 on, not about gaps inside the list. If no 1 is there, the answer is 1.', wrong: 'Counts on from the smallest number in the list', shows: { tags: [6, 8, 7] } },
    { title: 'Counting a double as two numbers', text: 'After sorting, the second 3 stands where a 4 is expected, and that looks like a gap. Leave doubles out before you compare places with numbers.', wrong: 'Sorts and stumbles over a number that is there twice', shows: { tags: [1, 1, 2] } },
    { title: 'One swap per place', text: 'The number that comes in by a swap can have another home too. If the walk goes on at once and that home lies further left, the number is never sent there. Use `while`, not `if`.', wrong: 'Swaps only once at each place', shows: { tags: [3, 4, 2, 1] } },
    { title: 'Swapping equal numbers for ever', text: 'If the home of a 3 already holds a 3, a swap changes nothing, and the loop never ends. So compare with the number in the home, not with the place you stand on.' },
    { title: 'Forgetting n + 1', text: 'When the list holds exactly 1 to n, no place shows a gap. The answer is then one more than the length.', wrong: 'Forgets that nothing may be missing from 1 to n', shows: { tags: [2, 1, 3] } },
  ],
  questions: [
    { q: 'Why is the answer never larger than n + 1?', a: 'To push the answer beyond n + 1, the numbers 1 to n + 1 would all have to be in the list. That is one more than it has places.' },
    { q: 'Is a loop inside a loop not O(n²)?', a: 'Not here. Each round of the inner loop brings one number to its home for good, and there are only n homes. So the inner loop runs at most n times over the whole walk, however the rounds are spread.' },
    { q: 'Can I mark places with a minus sign?', a: 'Yes, that is a common variant. First replace everything outside of 1 to n by n + 1. Then, for each number v, make the entry at place v − 1 negative. The first place that is still positive shows the missing number.' },
    { q: 'What if the list has to stay as it is?', a: 'Then take the set, or a list of n + 1 flags. The flags are enough because larger numbers do not matter, and they need less room than a set.' },
    { q: 'Is sorting not enough?', a: 'It is, with O(n log n). Sort, then walk through and count the wanted number up whenever you meet it. Negative numbers and doubles are passed over by themselves.' },
  ],
}
