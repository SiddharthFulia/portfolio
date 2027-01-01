const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const placesOf = (list, x) => list.map((_, i) => i).filter((i) => list[i] === x)

export default {
  rank: 180,
  title: 'Second largest number',
  also: ['second highest value', 'second maximum', 'runner-up score'],
  level: 'easy',
  sections: ['sorting'],
  tags: ['sorting'],
  topics: ['arrays', 'sorting'],
  about: 'Find the largest number of a list that is smaller than the maximum, or say that there is none.',

  task: [
    'At a sports day everybody who reaches the highest score gets a gold medal, however many they are. The silver medal goes to the highest score below that one.',
    'You get all scores as a list `scores`. Return the score that wins silver. If all scores are equal, or there is only one, nobody gets silver: return -1.',
  ],
  call: {
    name: 'silverScore',
    takes: { scores: { type: 'int[]', label: 'Scores', min: 0, max: 1000000, least: 1, upTo: 100000, most: 8 } },
    gives: 'int',
  },
  examples: [
    { in: { scores: [28, 42, 31, 47, 39, 47, 36] }, out: 42, why: '47 is the highest score, and both who reached it get gold. The highest score below 47 is 42.' },
    { in: { scores: [50, 20, 35] }, out: 35, why: 'The first score wins gold. Of the two others 35 is the higher one.' },
    { in: { scores: [15, 15, 15] }, out: -1, why: 'Three gold medals. There is no lower score, so nobody gets silver.' },
    { in: { scores: [0, 8] }, out: 0, why: '0 is a score like any other, and here it is enough for silver.' },
  ],
  limits: [
    { is: '1 to 100,000 scores', so: 'Sorting them all is quick enough, but one look at each score will do.' },
    { is: 'Each score between 0 and 1,000,000', so: 'No score is below 0, so -1 can stand for “none”.' },
  ],
  hints: [
    'If the scores were in order, where would the answer stand? Think of a highest score that was reached several times.',
    'Do you need the order of all scores? Two numbers are enough to remember while you go through the list once.',
    'A new score can beat the best, equal it, lie between the two, or lie below both. What happens to the two numbers each time?',
  ],
  asks: {
    views: { scores: { type: 'row', label: 'scores' } },
    *steps({ scores }) {
      yield { say: 'You get the scores of seven people.', scores: { cells: scores } }
      yield { say: '47 is the highest score. Two people have it, and both get gold.', scores: { cells: scores, tone: { kept: [3, 5] } } }
      yield { say: 'The second 47 does not win silver. Silver needs a score below the highest.', scores: { cells: scores, tone: { kept: [3], bad: [5] } } }
      yield { say: '42 is the highest of the remaining scores, so 42 wins silver.', scores: { cells: scores, tone: { kept: [3, 5], good: [1] } } }
      yield { say: 'Asked for is the score, 42, and not its place. Without any lower score the answer would be -1.', scores: { cells: scores, tone: { good: [1] } } }
    },
  },
  hidden: [
    { name: 'One score', in: { scores: [7] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'Rising', in: { scores: [3, 9, 12, 40] }, breaks: 'Code that sorts the numbers as if they were words.', catches: ['Forgets to move the old gold down', 'Sorts the numbers as if they were words'] },
    { name: 'Falling', in: { scores: [40, 12, 9, 3] }, breaks: 'Code that lets only the old gold become silver.', catches: ['Only the old gold can become silver', 'Sorts the numbers as if they were words'] },
    { name: 'One, two and three digits', in: { scores: [9, 100, 10] }, breaks: 'Code that sorts the numbers as if they were words, or that lets only the old gold become silver.', catches: ['Only the old gold can become silver', 'Sorts the numbers as if they were words'] },
    { name: 'Two gold medals, one silver', in: { scores: [6, 2, 6] }, breaks: 'Code that takes the last but one after sorting.', catches: ['Takes the last but one after sorting', 'Only the old gold can become silver'] },
    { name: 'Only zeros', in: { scores: [0, 0] }, breaks: 'Code that takes the last but one after sorting.', catches: ['Takes the last but one after sorting'] },
    { name: 'The second best comes last', in: { scores: [10, 60, 20, 60, 30] }, breaks: 'Code that lets only the old gold become silver, or that takes the last but one after sorting.', catches: ['Takes the last but one after sorting', 'Only the old gold can become silver'] },
    { name: 'Largest scores', in: { scores: [999999, 1000000, 0, 1000000] }, breaks: 'Code that forgets to move the old gold down.', catches: ['Takes the last but one after sorting', 'Forgets to move the old gold down', 'Sorts the numbers as if they were words'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Code that forgets to move the old gold down, or that takes the last but one after sorting.', catches: ['Takes the last but one after sorting', 'Forgets to move the old gold down'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Code that forgets to move the old gold down.', catches: ['Forgets to move the old gold down'] },
  ],
  random(r, n = r.int(1, 8)) {
    const far = n > 8 ? 1000000 : r.pick([3, 12, 120])
    const scores = r.ints(n, 0, far), top = scores.reduce((a, b) => Math.max(a, b), 0)
    if (r.chance(0.4)) scores[r.int(0, n - 1)] = top
    return { scores }
  },
  worst: (n) => ({ scores: range(0, n) }),

  approaches: [
    {
      id: 'sort-and-walk-back',
      name: 'Sort, then walk back from the end',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting is the expensive part. The walk back over the highest score takes n steps at most. The sorted copy needs room for n numbers.',
      idea: [
        'Put the scores in order. The highest one now stands at the end, and all equal ones stand right beside it.',
        'Walk back from the end as long as the score is still the highest one. The first score that differs is the answer. If the walk falls off the front, there is none.',
      ],
      right: 'In the sorted list everything before a score is at most as large. So the first score from the end that is not the highest is larger than or equal to all that come before it, and that makes it the largest of the lower ones.',
      use: 'When the scores are sorted anyway, or when places three, four and five are wanted too.',
      views: { sorted: { type: 'row', label: 'scores in order' } },
      *steps({ scores }) {
        const n = scores.length, sorted = [...scores].sort((a, b) => a - b), top = sorted[n - 1]
        yield { at: 'sort', say: `Put the scores in order. The highest one, ${top}, stands at the end.`, vars: { top }, sorted: { cells: sorted, tone: { kept: [n - 1] } } }
        let i = n - 1
        while (i >= 0 && sorted[i] === top) {
          yield { at: 'back', say: i === n - 1 ? `Place ${i} holds the highest score itself. Go one place back.` : `Place ${i} holds ${top} as well. That is another gold medal, so go on.`, vars: { top, i }, sorted: { cells: sorted, at: { i }, tone: { kept: range(i, n) } } }
          i--
        }
        if (i < 0) {
          yield { at: 'none', say: `Every score is ${top}, and the walk has left the list. The answer is -1.`, vars: { top, i }, sorted: { cells: sorted, tone: { kept: range(0, n) } } }
          return -1
        }
        yield { at: 'found', say: `${sorted[i]} is less than ${top}, and nothing before it is larger. Silver goes to ${sorted[i]}.`, vars: { top, i }, sorted: { cells: sorted, at: { i }, tone: { kept: range(i + 1, n), good: [i] } } }
        return sorted[i]
      },
      code: {
        python: `
def silver_score(scores):
    ordered = sorted(scores)             #@ sort
    i = len(ordered) - 1
    while i >= 0 and ordered[i] == ordered[-1]:
        i -= 1                           #@ back
    if i < 0:
        return -1                        #@ none
    return ordered[i]                    #@ found
`,
        js: `
function silverScore(scores) {
  const sorted = [...scores].sort((a, b) => a - b);    //@ sort
  const top = sorted[sorted.length - 1];
  let i = sorted.length - 1;
  while (i >= 0 && sorted[i] === top) i--;             //@ back
  if (i < 0) return -1;                                //@ none
  return sorted[i];                                    //@ found
}
`,
        java: `
import java.util.*;

class Solution {
  static int silverScore(int[] scores) {
    int[] sorted = scores.clone();
    Arrays.sort(sorted);                       //@ sort
    int i = sorted.length - 1, top = sorted[i];
    while (i >= 0 && sorted[i] == top) i--;    //@ back
    if (i < 0) return -1;                      //@ none
    return sorted[i];                          //@ found
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int silverScore(vector<int> scores) {
  sort(scores.begin(), scores.end());          //@ sort
  int i = (int)scores.size() - 1, top = scores[i];
  while (i >= 0 && scores[i] == top) i--;      //@ back
  if (i < 0) return -1;                        //@ none
  return scores[i];                            //@ found
}
`,
      },
    },
    {
      id: 'two-walks',
      name: 'Two walks: first gold, then silver',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each walk looks at every score once, so 2n looks in all. Two numbers are kept.',
      idea: [
        'The task has two parts, so do one after the other. The first walk finds the highest score.',
        'The second walk looks for the highest score again, but passes over every score that won gold. It starts with -1, and that is what remains if all of them did.',
      ],
      right: 'The second walk compares all scores below the maximum and no others. So it finds the largest of exactly those that may win silver.',
      use: 'When the list can be read twice. There is hardly anything in it that can go wrong.',
      views: { scores: { type: 'row', label: 'scores' }, medals: { type: 'map', label: 'found so far' } },
      *steps({ scores }) {
        const n = scores.length
        let gold = -1, silver = -1
        const view = (tone, now) => ({ scores: { cells: scores, ...tone }, medals: { pairs: [['gold', gold], ['silver', silver]], tone: now } })
        for (let i = 0; i < n; i++) {
          const x = scores[i], more = x > gold, old = gold
          if (more) gold = x
          yield { at: more ? ['gold', 'higher'] : 'gold', say: i ? `${x} against ${old}: ${more ? `${x} is higher, so gold is now ${x}.` : `not higher, gold stays ${gold}.`}` : `First walk, looking for gold only. The first score is ${x}.`, vars: { x, gold }, ...view({ at: { i }, tone: more ? { good: [i] } : { now: [i] } }, more ? { good: ['gold'] } : {}) }
        }
        for (let i = 0; i < n; i++) {
          const x = scores[i], more = x < gold && x > silver, old = silver, tops = placesOf(scores, gold)
          if (more) silver = x
          const why = x === gold ? `${x} won gold, so it is passed over.` : more ? `${x} is below ${gold} and more than ${old}. Silver is now ${x}.` : `${x} is not more than ${old}, silver stays.`
          yield { at: more ? ['silver', 'second'] : 'silver', say: `${i ? '' : 'Second walk, for silver. '}${why}`, vars: { x, gold, silver }, ...view({ at: { i }, tone: { kept: tops, ...(x === gold ? {} : more ? { good: [i] } : { now: [i] }) } }, more ? { good: ['silver'] } : {}) }
        }
        yield { at: 'end', say: silver < 0 ? 'No score lies below the highest one. Silver is still -1, and that is the answer.' : `Both walks are done. Silver goes to ${silver}.`, vars: { gold, silver }, ...view({ tone: { kept: placesOf(scores, gold), good: placesOf(scores, silver) } }, { good: ['silver'] }) }
        return silver
      },
      code: {
        python: `
def silver_score(scores):
    gold = silver = -1
    for x in scores:
        if x > gold:                  #@ gold
            gold = x                  #@ higher
    for x in scores:
        if x < gold and x > silver:   #@ silver
            silver = x                #@ second
    return silver                     #@ end
`,
        js: `
function silverScore(scores) {
  let gold = -1, silver = -1;
  for (const x of scores) {
    if (x > gold) gold = x;                    //@ gold higher
  }
  for (const x of scores) {
    if (x < gold && x > silver) silver = x;    //@ silver second
  }
  return silver;                               //@ end
}
`,
        java: `
class Solution {
  static int silverScore(int[] scores) {
    int gold = -1, silver = -1;
    for (int x : scores) {
      if (x > gold) gold = x;                    //@ gold higher
    }
    for (int x : scores) {
      if (x < gold && x > silver) silver = x;    //@ silver second
    }
    return silver;                               //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int silverScore(const vector<int>& scores) {
  int gold = -1, silver = -1;
  for (int x : scores) {
    if (x > gold) gold = x;                    //@ gold higher
  }
  for (int x : scores) {
    if (x < gold && x > silver) silver = x;    //@ silver second
  }
  return silver;                               //@ end
}
`,
      },
    },
    {
      id: 'keep-the-best-two',
      name: 'Keep the two best in one walk',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk with at most three comparisons per score. Nothing is stored but the two best scores.',
      idea: [
        'Carry two numbers along: `gold`, the highest score so far, and `silver`, the highest below it. Every new score meets one of three cases.',
        'It beats gold: then it takes the gold, and the old gold becomes silver. It lies between the two: then it takes the silver. In all other cases, also when it equals gold, nothing changes.',
      ],
      right: 'After each score the two numbers are right for the part of the list that was read. When gold is beaten, everything read before lies below the new gold, and the highest of it is the old gold, so that one has to move down. A score between the two is the highest below gold. A score equal to gold is not below it, so silver has to stay.',
      use: 'The usual choice, and the only one of the three that works when the scores come in one by one and cannot be read twice.',
      views: { scores: { type: 'row', label: 'scores' }, medals: { type: 'map', label: 'the two best so far' } },
      *steps({ scores }) {
        let gold = -1, silver = -1
        const view = (tone, now) => ({ scores: { cells: scores, ...tone }, medals: { pairs: [['gold', gold], ['silver', silver]], tone: now } })
        yield { at: 'start', say: 'One walk is enough if you always know the two best different scores so far. Both start at -1, below every possible score.', vars: { gold, silver }, ...view({}, {}) }
        for (let i = 0; i < scores.length; i++) {
          const x = scores[i], seen = range(0, i)
          if (x > gold) {
            const old = gold
            silver = gold
            gold = x
            yield { at: 'beat', say: old < 0 ? `${x} is the first score. It takes the gold, and silver stays empty with -1.` : `${x} beats the gold of ${old}. ${x} takes the gold, and ${old} moves down to silver.`, vars: { x, gold, silver }, ...view({ at: { x: i }, tone: { kept: seen, good: [i] } }, { good: ['gold'], ...(old < 0 ? {} : { now: ['silver'] }) }) }
          } else if (x < gold && x > silver) {
            const old = silver
            silver = x
            yield { at: ['between', 'second'], say: `${x} is below ${gold} but above ${old}. It takes the silver.`, vars: { x, gold, silver }, ...view({ at: { x: i }, tone: { kept: seen, good: [i] } }, { good: ['silver'] }) }
          } else {
            yield { at: 'between', say: x === gold ? `${x} equals the gold. That is one more gold medal, silver stays ${silver}.` : `${x} is not above the silver of ${silver}. Nothing changes.`, vars: { x, gold, silver }, ...view({ at: { x: i }, tone: { kept: seen, now: [i] } }, {}) }
          }
        }
        yield { at: 'end', say: silver < 0 ? 'The list is read and no score was below the gold. The answer is -1.' : `The list is read once, and silver goes to ${silver}.`, vars: { gold, silver }, ...view({ tone: { good: placesOf(scores, silver) } }, { good: ['silver'] }) }
        return silver
      },
      code: {
        python: `
def silver_score(scores):
    gold = silver = -1                 #@ start
    for x in scores:
        if x > gold:                   #@ beat
            gold, silver = x, gold     #@ beat
        elif silver < x < gold:        #@ between
            silver = x                 #@ second
    return silver                      #@ end
`,
        js: `
function silverScore(scores) {
  let gold = -1, silver = -1;              //@ start
  for (const x of scores) {
    if (x > gold) {                        //@ beat
      silver = gold;                       //@ beat
      gold = x;                            //@ beat
    } else if (x < gold && x > silver) {   //@ between
      silver = x;                          //@ second
    }
  }
  return silver;                           //@ end
}
`,
        java: `
class Solution {
  static int silverScore(int[] scores) {
    int gold = -1, silver = -1;              //@ start
    for (int x : scores) {
      if (x > gold) {                        //@ beat
        silver = gold;                       //@ beat
        gold = x;                            //@ beat
      } else if (x < gold && x > silver) {   //@ between
        silver = x;                          //@ second
      }
    }
    return silver;                           //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int silverScore(const vector<int>& scores) {
  int gold = -1, silver = -1;              //@ start
  for (int x : scores) {
    if (x > gold) {                        //@ beat
      silver = gold;                       //@ beat
      gold = x;                            //@ beat
    } else if (x < gold && x > silver) {   //@ between
      silver = x;                          //@ second
    }
  }
  return silver;                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the last but one after sorting',
      js: `
function silverScore(scores) {
  const sorted = [...scores].sort((a, b) => a - b);
  return sorted.length > 1 ? sorted[sorted.length - 2] : -1;
}
`,
    },
    {
      name: 'Only the old gold can become silver',
      js: `
function silverScore(scores) {
  let gold = -1, silver = -1;
  for (const x of scores) {
    if (x > gold) {
      silver = gold;
      gold = x;
    }
  }
  return silver;
}
`,
    },
    {
      name: 'Forgets to move the old gold down',
      js: `
function silverScore(scores) {
  let gold = -1, silver = -1;
  for (const x of scores) {
    if (x > gold) gold = x;
    else if (x < gold && x > silver) silver = x;
  }
  return silver;
}
`,
    },
    {
      name: 'Sorts the numbers as if they were words',
      js: `
function silverScore(scores) {
  const different = [...new Set(scores)].sort();
  return different.length > 1 ? different[different.length - 2] : -1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the last but one place', text: 'After sorting, the last but one place can hold the highest score a second time. You have to step over all of its copies first.', wrong: 'Takes the last but one after sorting', shows: { scores: [6, 2, 6] } },
    { title: 'Losing the old best score', text: 'When a new score takes the gold, the old one is the best of the rest. If it is overwritten and not moved down, it is gone.', wrong: 'Forgets to move the old gold down', shows: { scores: [3, 9, 12, 40] } },
    { title: 'Not looking between the two', text: 'If the highest score comes early, nothing beats it any more. Then silver can only come from a score that lies between the two.', wrong: 'Only the old gold can become silver', shows: { scores: [50, 20, 35] } },
    { title: 'Sorting without a rule in JavaScript', text: 'There `sort()` compares numbers as text, so 9 comes after 100. Hand over the comparison: `sort((a, b) => a - b)`.', wrong: 'Sorts the numbers as if they were words', shows: { scores: [9, 100, 10] } },
  ],
  questions: [
    { q: 'What if equal scores should each count as one place?', a: 'Then the second of two equal best scores is the answer. In the walk, `x < gold` falls away, and a score that equals the gold takes the silver.' },
    { q: 'How do I start when negative numbers are allowed?', a: 'Below everything that can come, with minus infinity or the smallest whole number of the language. Then -1 can no longer mean “none”, so say that in another way, for example with a flag or `null`.' },
    { q: 'How many comparisons are needed at least?', a: 'With n different numbers, n − 1 to find the largest and about log₂ n more for the second: play it as a knockout tournament, then compare only those who lost directly against the winner. In practice the simple walk is quicker.' },
    { q: 'Does this work for the third or the tenth largest?', a: 'For the third with three numbers and one more case. Beyond that keep the k best different scores in a small heap, or remove the repeats and choose a method that splits the list around a middle value.' },
  ],
}
