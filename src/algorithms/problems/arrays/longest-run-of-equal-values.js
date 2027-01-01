const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const and = (list) => list.join(', ').replace(/, ([^,]*)$/, ' and $1')
const times = (n) => (n === 1 ? '1 roll' : `${n} rolls`)

export default {
  rank: 672,
  title: 'Longest run of equal values',
  known: ['run length'],
  also: ['longest streak', 'max consecutive equal elements', 'longest sequence of the same number'],
  level: 'easy',
  tags: ['counting', 'greedy'],
  topics: ['arrays'],
  about: 'Find how many equal neighbours stand side by side at most, and do not forget the run at the very end.',

  task: [
    'Somebody has rolled a die many times and written down every result in a list `rolls`. A run is a piece of the list in which the same number comes again and again, with nothing else in between.',
    'Return the length of the longest run. A single roll is a run of length 1. If nobody has rolled yet, the list is empty and the answer is 0.',
  ],
  call: {
    name: 'longestRun',
    takes: { rolls: { type: 'int[]', label: 'Rolls', min: 1, max: 6, least: 0, upTo: 100000, most: 10 } },
    gives: 'int',
  },
  examples: [
    { in: { rolls: [5, 5, 5, 2, 6, 1, 6, 6, 6, 6] }, out: 4, why: 'The run of four 6s at the end. The 6 at place 4 does not belong to it, because a 1 stands in between.' },
    { in: { rolls: [2, 3, 2, 2, 3, 2] }, out: 2, why: 'The 2 came four times, but never more than twice in a row.' },
    { in: { rolls: [4, 1, 3] }, out: 1, why: 'No two equal neighbours. Each roll is a run of its own.' },
    { in: { rolls: [] }, out: 0, why: 'No rolls, so there is no run either.' },
  ],
  limits: [
    { is: '0 to 100,000 rolls', so: 'Counting on from every place would be 5 billion steps if all rolls are equal.' },
    { is: 'Each roll from 1 to 6', so: 'The way of counting works for any values. They only have to be equal or not.' },
  ],
  hints: [
    'Read the list aloud, one roll after the other, and count along: “five, one. Five, two. Five, three. Two, one …” When do you start again, and with which number?',
    'You need two numbers: how long the current run is, and the longest one so far. When is the right moment to compare the two?',
    'Compare after every roll, not only when a run is over. The last run of the list is never followed by another number that could end it.',
  ],
  asks: {
    views: { rolls: { type: 'row', label: 'rolls' } },
    *steps({ rolls }) {
      const draw = (say, tone = {}, span) => ({ say, rolls: { cells: rolls, tone, span: span ? { run: span } : {} } })
      yield draw('Ten rolls of a die, in the order in which they came.')
      yield draw('Three 5s follow each other. That is a run of length 3.', { pair: [0, 1, 2] }, [0, 2])
      yield draw('The 2 stands alone. That is a run too, of length 1.', { pair: [3] }, [3, 3])
      yield draw('The 6 at place 4 and the later ones are not one run. The 1 stands in between.', { bad: [5], pair: [4, 6, 7, 8, 9] })
      yield draw('Four 6s in a row, up to the end of the list. No run is longer.', { good: [6, 7, 8, 9] }, [6, 9])
      yield draw('Asked for is the length, 4, not the number on the die.', { good: [6, 7, 8, 9] }, [6, 9])
    },
  },
  hidden: [
    { name: 'One roll', in: { rolls: [3] }, breaks: 'Code that compares only when two neighbours are equal.', catches: ['Forgets the run that ends with the list', 'Compares only when two neighbours are equal'] },
    { name: 'All equal', in: { rolls: [6, 6, 6, 6, 6] }, breaks: 'Code that forgets the run that ends with the list.', catches: ['Forgets the run that ends with the list'] },
    { name: 'Longest run at the start', in: { rolls: [1, 1, 1, 4, 4, 2] }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'Longest run in the middle', in: { rolls: [2, 5, 5, 5, 5, 3, 3] }, breaks: 'Code that starts over at 0 and not at 1.', catches: ['Starts over at 0 and not at 1'] },
    { name: 'Longest run at the end', in: { rolls: [3, 3, 1, 2, 2, 2] }, breaks: 'Code that starts over at 0 and not at 1, or that forgets the run that ends with the list.', catches: ['Forgets the run that ends with the list', 'Starts over at 0 and not at 1'] },
    { name: 'Two values in turn', in: { rolls: [1, 2, 1, 2, 1, 2, 1] }, breaks: 'Code that counts how often a number comes in the whole list.', catches: ['Counts how often a number comes in the whole list', 'Compares only when two neighbours are equal'] },
    { name: 'Two rolls, equal', in: { rolls: [4, 4] }, breaks: 'Code that forgets the run that ends with the list.', catches: ['Forgets the run that ends with the list'] },
    { name: 'Two rolls, different', in: { rolls: [4, 5] }, breaks: 'Code that compares only when two neighbours are equal.', catches: ['Compares only when two neighbours are equal'] },
    { name: 'A run right behind a run', in: { rolls: [2, 2, 2, 2, 5, 5, 5, 5, 5, 1] }, breaks: 'Code that starts over at 0 and not at 1.', catches: ['Starts over at 0 and not at 1'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Code that counts how often a number comes in the whole list, or that starts over at 0 and not at 1.', catches: ['Counts how often a number comes in the whole list', 'Starts over at 0 and not at 1'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Count on from every place” runs out of time here in some languages.', catches: ['count-from-each-place: python, cpp', 'Forgets the run that ends with the list'], near: ['count-from-each-place: js, java'] },
  ],
  random: (r, n = r.int(0, 10)) => { const rolls = []; while (rolls.length < n) { const x = r.int(1, 6), k = r.chance(0.5) ? 1 : r.int(1, 5); for (let i = 0; i < k && rolls.length < n; i++) rolls.push(x) } return { rolls } },
  worst: (n) => ({ rolls: Array(n).fill(6) }),

  approaches: [
    {
      id: 'count-from-each-place',
      name: 'Count on from every place',
      time: 'O(n²)', space: 'O(1)',
      cost: 'A long run is counted again from each of its places: a run of 100 costs 100 + 99 + 98 and so on, about 5,000 steps.',
      idea: 'Put a finger on the first roll and count how far the same number goes on. Note the length. Then put the finger on the second roll and do the same, and so on. The largest number you noted is the answer.',
      right: 'The longest run begins somewhere, and at some time the finger stands exactly there. From that place the count gives its full length. From other places the count can only be shorter, so nothing too large is ever noted.',
      use: 'To check the faster ways, or for lists with short runs, where little is counted twice.',
      views: { rolls: { type: 'row', label: 'rolls' } },
      *steps({ rolls }) {
        const n = rolls.length
        let best = 0
        yield { at: 'begin', say: 'No run is known yet, so the best length is 0.', vars: { best }, rolls: { cells: rolls } }
        for (let first = 0; first < n; first++) {
          let end = first
          while (end < n && rolls[end] === rolls[first]) end++
          const length = end - first, better = length > best, tail = first && rolls[first - 1] === rolls[first]
          if (better) best = length
          yield {
            at: ['count', ...(end - first > 1 ? ['longer'] : []), ...(better ? ['best'] : [])],
            say: `From place ${first} on: ${length === 1 ? `one ${rolls[first]}` : `${length} times a ${rolls[first]}`}. ${better ? 'That is the longest run so far.' : tail ? 'This is only the rest of a run that was counted before.' : `Not longer than ${best}.`}`,
            vars: { best, length },
            rolls: { cells: rolls, at: { first }, span: { run: [first, end - 1] }, tone: { [better ? 'good' : 'now']: range(first, end) } },
          }
        }
        yield { at: 'end', say: n ? `Every place was the beginning once. The longest run has ${times(best)}.` : 'There are no rolls, so the answer is 0.', vars: { best }, rolls: { cells: rolls } }
        return best
      },
      code: {
        python: `
def longest_run(rolls):
    best = 0                                    #@ begin
    for first in range(len(rolls)):
        end = first
        while end < len(rolls) and rolls[end] == rolls[first]:   #@ count
            end += 1                            #@ longer
        if end - first > best:
            best = end - first                  #@ best
    return best                                 #@ end
`,
        js: `
function longestRun(rolls) {
  let best = 0;                                 //@ begin
  for (let first = 0; first < rolls.length; first++) {
    let end = first;
    while (end < rolls.length && rolls[end] === rolls[first]) {   //@ count
      end++;                                    //@ longer
    }
    if (end - first > best) {
      best = end - first;                       //@ best
    }
  }
  return best;                                  //@ end
}
`,
        java: `
class Solution {
  static int longestRun(int[] rolls) {
    int best = 0;                               //@ begin
    for (int first = 0; first < rolls.length; first++) {
      int end = first;
      while (end < rolls.length && rolls[end] == rolls[first]) {   //@ count
        end++;                                  //@ longer
      }
      if (end - first > best) {
        best = end - first;                     //@ best
      }
    }
    return best;                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int longestRun(const vector<int>& rolls) {
  int n = rolls.size();
  int best = 0;                                 //@ begin
  for (int first = 0; first < n; first++) {
    int end = first;
    while (end < n && rolls[end] == rolls[first]) {   //@ count
      end++;                                    //@ longer
    }
    if (end - first > best) {
      best = end - first;                       //@ best
    }
  }
  return best;                                  //@ end
}
`,
      },
    },
    {
      id: 'one-counter',
      name: 'One counter that starts over',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each roll is compared with the one before it, and that is all.',
      idea: [
        'Walk along the list once and keep a counter for the run you are in. If a roll is the same as the one before it, the run gets one longer. If it is different, a new run begins. It has one roll already, so the counter starts over at 1, not at 0.',
        'After every roll, compare the counter with the longest run so far. If you do this only when a run ends, you miss the last one: behind it comes no other number that would end it.',
      ],
      right: 'After each roll the counter is the length of the run that ends exactly here. Every run ends somewhere, and at that moment its full length is in the counter and is compared. That holds for the run at the end of the list as well.',
      use: 'The usual way. It also works when the rolls come in one after the other and are not stored.',
      views: { rolls: { type: 'row', label: 'rolls' } },
      *steps({ rolls }) {
        const n = rolls.length
        let best = 0, run = 0, spot = null
        yield { at: 'begin', say: 'No roll was read, so both numbers are 0.', vars: { best, run }, rolls: { cells: rolls } }
        for (let i = 0; i < n; i++) {
          const same = i > 0 && rolls[i] === rolls[i - 1]
          run = same ? run + 1 : 1
          const better = run > best
          if (better) { best = run; spot = [i - run + 1, i] }
          const what = same ? `Another ${rolls[i]}, the run has ${times(run)} now` : i ? `A ${rolls[i]} after a ${rolls[i - 1]}. A new run begins, with 1 roll` : `The first roll, a ${rolls[i]}. It is a run of 1`
          yield {
            at: [same ? 'grow' : 'fresh', ...(better ? ['best'] : [])],
            say: `${what}. ${better ? 'No run was longer up to now.' : run === best ? `As long as the best one, not longer.` : `The best one is still ${best}.`}`,
            vars: { best, run },
            rolls: { cells: rolls, at: { i }, span: { run: [i - run + 1, i], best: spot }, tone: { gone: range(0, i - run + 1), kept: range(i - run + 1, i), now: [i] } },
          }
        }
        yield { at: 'end', say: n ? `The list is through. The longest run has ${times(best)}.` : 'There are no rolls, so the answer is 0.', vars: { best }, rolls: { cells: rolls, tone: spot ? { good: range(spot[0], spot[1] + 1) } : {}, span: spot ? { best: spot } : {} } }
        return best
      },
      code: {
        python: `
def longest_run(rolls):
    best = run = 0                               #@ begin
    for i in range(len(rolls)):
        if i > 0 and rolls[i] == rolls[i - 1]:
            run += 1                             #@ grow
        else:
            run = 1                              #@ fresh
        if run > best:
            best = run                           #@ best
    return best                                  #@ end
`,
        js: `
function longestRun(rolls) {
  let best = 0, run = 0;                         //@ begin
  for (let i = 0; i < rolls.length; i++) {
    if (i > 0 && rolls[i] === rolls[i - 1]) {
      run++;                                     //@ grow
    } else {
      run = 1;                                   //@ fresh
    }
    if (run > best) {
      best = run;                                //@ best
    }
  }
  return best;                                   //@ end
}
`,
        java: `
class Solution {
  static int longestRun(int[] rolls) {
    int best = 0, run = 0;                       //@ begin
    for (int i = 0; i < rolls.length; i++) {
      if (i > 0 && rolls[i] == rolls[i - 1]) {
        run++;                                   //@ grow
      } else {
        run = 1;                                 //@ fresh
      }
      if (run > best) {
        best = run;                              //@ best
      }
    }
    return best;                                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int longestRun(const vector<int>& rolls) {
  int n = rolls.size();
  int best = 0, run = 0;                         //@ begin
  for (int i = 0; i < n; i++) {
    if (i > 0 && rolls[i] == rolls[i - 1]) {
      run++;                                     //@ grow
    } else {
      run = 1;                                   //@ fresh
    }
    if (run > best) {
      best = run;                                //@ best
    }
  }
  return best;                                   //@ end
}
`,
      },
    },
    {
      id: 'jump-ahead',
      name: 'Jump ahead by the best length',
      time: 'O(n)', space: 'O(1)',
      cost: 'At worst each roll is looked at a few times. After a long run it gets better: in 100,000 rolls of a real die only about a third of the places are looked at.',
      idea: [
        'Say you know a run of 3. Now only a run of 4 or more is of any use. If one begins at your place, it must still go on 3 places further. So **look there first**, not at the next roll.',
        'From that place walk back towards your own as long as the rolls are equal. If you meet a different one, no longer run begins before that point. So go on right behind it. The rolls in between are never looked at.',
        'If you get back to your place without a difference, you have found a longer run. Follow it to its end and note the new length. From now on the jumps are longer.',
      ],
      right: 'Say the walk back finds two different rolls side by side. A run longer than the best one that begins before them, but not before your place, would have to reach the place you jumped to. So it would contain both, and that cannot be. All those beginnings are out, and only useless ones were skipped.',
      use: 'When looking at a value is slow, such as reading from far away. For a list in memory the plain counter is just as good and easier to get right.',
      views: { rolls: { type: 'row', label: 'rolls' } },
      *steps({ rolls }) {
        const n = rolls.length, seen = new Set()
        const unseen = () => range(0, n).filter((i) => !seen.has(i))
        let start = 0, best = 0, spot = null
        yield { at: 'begin', say: n ? 'No run is known yet. Begin at place 0.' : 'There are no rolls to look at.', vars: { best }, rolls: { cells: rolls } }
        while (start + best < n) {
          const goal = start + best, x = rolls[goal]
          seen.add(goal)
          if (best) yield {
            at: 'jump', say: `A run longer than ${best} that begins at place ${start} must still go on at place ${goal}. Look there first: a ${x}.`,
            vars: { best }, rolls: { cells: rolls, at: { start }, tone: { now: [goal] }, span: { best: [...spot, 'pair'], 'has to be equal': [start, goal, 'now'] } },
          }
          let i = goal
          while (i > start && rolls[i - 1] === rolls[i]) { seen.add(i - 1); i-- }
          if (i > start) {
            seen.add(i - 1)
            const free = unseen().filter((p) => p >= start && p < i - 1)
            yield {
              at: 'back', say: `${i === goal ? '' : `Walk back over the ${x}s. `}At place ${i - 1} stands a ${rolls[i - 1]}, so the ${x}s begin at place ${i}. Go on there.${free.length ? ` ${free.length === 1 ? `Place ${free[0]} is` : `Places ${and(free)} are`} never looked at.` : ''}`,
              vars: { best }, rolls: { cells: rolls, at: { start }, tone: { gone: free, bad: [i - 1], pair: range(i, goal + 1) }, span: { best: spot && [...spot, 'pair'] } },
            }
            start = i
          } else {
            let end = goal + 1
            while (end < n && rolls[end] === rolls[start]) { seen.add(end); end++ }
            if (end < n) seen.add(end)
            const old = best
            best = end - start; spot = [start, end - 1]
            yield {
              at: ['found', 'follow', ...(end > goal + 1 ? ['longer'] : [])], say: `${old ? `All the way back only ${x}s, so this run is longer than ${old}` : `A run of the ${x} begins here`}. Follow it to its end: ${times(best)}.`,
              vars: { best }, rolls: { cells: rolls, at: { start }, tone: { good: range(start, end) }, span: { best: [...spot, 'pair'] } },
            }
            start = end
          }
        }
        const never = unseen()
        yield { at: 'end', say: n ? `${start < n ? `From place ${start} on there is no room for a run longer than ${best}. ` : ''}The longest has ${times(best)}.${never.length ? ` ${never.length === 1 ? `Place ${never[0]} was` : `Places ${and(never)} were`} never looked at.` : ''}` : 'The answer is 0.', vars: { best }, rolls: { cells: rolls, tone: spot ? { good: range(spot[0], spot[1] + 1), gone: never } : {} } }
        return best
      },
      code: {
        python: `
def longest_run(rolls):
    n = len(rolls)
    start = best = 0                             #@ begin
    while start + best < n:
        i = start + best                         #@ jump
        while i > start and rolls[i - 1] == rolls[i]:
            i -= 1
        if i > start:
            start = i                            #@ back
        else:
            end = start + best + 1               #@ found
            while end < n and rolls[end] == rolls[start]: #@ follow
                end += 1 #@ longer
            best = end - start                   #@ follow
            start = end
    return best                                  #@ end
`,
        js: `
function longestRun(rolls) {
  const n = rolls.length;
  let start = 0, best = 0;                       //@ begin
  while (start + best < n) {
    let i = start + best;                        //@ jump
    while (i > start && rolls[i - 1] === rolls[i]) {
      i--;
    }
    if (i > start) {
      start = i;                                 //@ back
    } else {
      let end = start + best + 1;                //@ found
      while (end < n && rolls[end] === rolls[start]) { //@ follow
        end++; //@ longer
      }
      best = end - start;                        //@ follow
      start = end;
    }
  }
  return best;                                   //@ end
}
`,
        java: `
class Solution {
  static int longestRun(int[] rolls) {
    int n = rolls.length;
    int start = 0, best = 0;                     //@ begin
    while (start + best < n) {
      int i = start + best;                      //@ jump
      while (i > start && rolls[i - 1] == rolls[i]) {
        i--;
      }
      if (i > start) {
        start = i;                               //@ back
      } else {
        int end = start + best + 1;              //@ found
        while (end < n && rolls[end] == rolls[start]) { //@ follow
          end++; //@ longer
        }
        best = end - start;                      //@ follow
        start = end;
      }
    }
    return best;                                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int longestRun(const vector<int>& rolls) {
  int n = rolls.size();
  int start = 0, best = 0;                       //@ begin
  while (start + best < n) {
    int i = start + best;                        //@ jump
    while (i > start && rolls[i - 1] == rolls[i]) {
      i--;
    }
    if (i > start) {
      start = i;                                 //@ back
    } else {
      int end = start + best + 1;                //@ found
      while (end < n && rolls[end] == rolls[start]) { //@ follow
        end++; //@ longer
      }
      best = end - start;                        //@ follow
      start = end;
    }
  }
  return best;                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Forgets the run that ends with the list',
      js: `
function longestRun(rolls) {
  let best = 0, run = 1;
  for (let i = 1; i < rolls.length; i++) {
    if (rolls[i] === rolls[i - 1]) {
      run++;
    } else {
      best = Math.max(best, run);
      run = 1;
    }
  }
  return best;
}
`,
    },
    {
      name: 'Counts how often a number comes in the whole list',
      js: `
function longestRun(rolls) {
  const count = new Map();
  let best = 0;
  for (const x of rolls) {
    count.set(x, (count.get(x) ?? 0) + 1);
    best = Math.max(best, count.get(x));
  }
  return best;
}
`,
    },
    {
      name: 'Starts over at 0 and not at 1',
      js: `
function longestRun(rolls) {
  if (!rolls.length) return 0;
  let best = 1, run = 1;
  for (let i = 1; i < rolls.length; i++) {
    run = rolls[i] === rolls[i - 1] ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}
`,
    },
    {
      name: 'Compares only when two neighbours are equal',
      js: `
function longestRun(rolls) {
  let best = 0, run = 1;
  for (let i = 1; i < rolls.length; i++) {
    if (rolls[i] === rolls[i - 1]) {
      run++;
      best = Math.max(best, run);
    } else {
      run = 1;
    }
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Losing the last run', text: 'If you compare only when a different number comes, the last run is never compared, because no number follows it. Compare after every roll, or once more after the loop.', wrong: 'Forgets the run that ends with the list', shows: { rolls: [1, 5, 5] } },
    { title: 'Starting over at 0', text: 'The roll that ends a run is itself the first one of the next. So the new counter is 1. With 0, every run but the first is one too short.', wrong: 'Starts over at 0 and not at 1', shows: { rolls: [1, 5, 5, 5] } },
    { title: 'Counting all equal rolls together', text: 'How often a number comes in the whole list is another question. A run ends as soon as something else stands in between.', wrong: 'Counts how often a number comes in the whole list', shows: { rolls: [3, 6, 3] } },
    { title: 'Forgetting runs of one', text: 'If no two neighbours are equal, the answer is 1. A program that only compares inside of longer runs says 0 here.', wrong: 'Compares only when two neighbours are equal', shows: { rolls: [1, 2] } },
  ],
  questions: [
    { q: 'What is the longest run good for?', a: 'It gives away invented luck. Toss a coin 100 times, and in about 97 of 100 cases the same side comes at least 5 times in a row, in 4 of 5 cases even 6 times. People who make up such a list seldom dare to write more than 4.' },
    { q: 'How do I also learn which number it was, and where?', a: 'Whenever the longest run gets longer, note the current place too. The run ends there, it begins at that place minus the length plus 1, and the number is the one that stands there.' },
    { q: 'What if two runs are equally long?', a: 'Then the length is the same and nothing changes. If you want the place, “longer than” keeps the first of them and “at least as long” the last.' },
    { q: 'Can the longest run be found without looking at every value?', a: 'Often yes. Once a run of b is known, a longer one must cover one of every b + 1 places, so it is enough to look that far ahead. The last solution does it. With short runs it saves little.' },
    { q: 'What does this have to do with packing data?', a: 'A row such as 6, 6, 6, 6 can be written as “four times 6”. Pictures with large plain areas get much smaller that way. The walk with one counter is exactly how such a packer reads.' },
  ],
  related: ['longest-run-of-ones-with-k-flips', 'longest-run-of-consecutive-numbers', 'largest-sum-of-a-stretch'],
}
