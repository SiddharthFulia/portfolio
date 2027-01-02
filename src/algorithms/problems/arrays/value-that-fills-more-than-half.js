const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const placesOf = (nums, x) => nums.map((_, i) => i).filter((i) => nums[i] === x)

export default {
  rank: 52,
  title: 'The value that fills more than half',
  known: ['Boyer-Moore majority vote'],
  also: ['majority element', 'majority number', 'Boyer-Moore voting'],
  level: 'easy',
  tags: ['counting', 'hash map', 'sorting'],
  topics: ['arrays', 'hash-tables', 'sorting'],
  about: 'Find the value that takes up more than half of all places in a list.',

  task: [
    'In a vote, `votes[i]` is the number of the candidate that voter `i` has chosen. One candidate has got more than half of all votes.',
    'Return the number of this candidate. You may rely on it that there is one: with 8 votes it has at least 5, with 9 votes at least 5 too.',
  ],
  call: {
    name: 'findWinner',
    takes: { votes: { type: 'int[]', label: 'Votes', min: 0, max: 1000000, least: 1, upTo: 100000, most: 10 } },
    gives: 'int',
    valid({ votes }) {
      const count = new Map()
      for (const v of votes) count.set(v, (count.get(v) ?? 0) + 1)
      if (![...count.values()].some((n) => 2 * n > votes.length)) return 'Votes: one candidate needs more than half of all votes.'
    },
  },
  examples: [
    { in: { votes: [6, 6, 2, 2, 2, 6, 4, 6, 6] }, out: 6, why: 'Candidate 6 has 5 of the 9 votes. Candidate 2 has the longest row without a gap, but only 3 votes.' },
    { in: { votes: [7, 7, 3] }, out: 7, why: '2 of 3 votes are more than half.' },
    { in: { votes: [5, 8, 5, 8, 8] }, out: 8, why: 'Candidate 8 has 3 of 5 votes. The 5 is the first to come twice, but 2 of 5 are less than half.' },
  ],
  limits: [
    { is: '1 to 100,000 votes', so: 'Counting again for every single vote would be up to 10 billion comparisons.' },
    { is: 'Candidates are numbers from 0 to 1,000,000', so: 'A list with one counter for each possible number would be mostly empty. A map only holds those that occur.' },
  ],
  hints: [
    'A map from candidate to number of votes solves it in one walk. Can you also do it without a map?',
    'Let two voters who disagree leave the room together. What happens to the winner’s lead?',
    'Keep one candidate and one counter: a vote for the candidate adds 1, any other vote takes 1 away. What do you do when the counter is at 0?',
  ],
  asks: {
    views: { votes: { type: 'row', label: 'votes' } },
    *steps({ votes }) {
      const draw = (say, tone = {}) => ({ say, votes: { cells: votes, tone } })
      yield draw('Nine people have voted. Each cell holds the number of the candidate they chose.')
      yield draw('More than half of 9 means at least 5 votes.')
      yield draw('Candidate 2 has three votes in a row. That is only 3 of 9, rows do not count.', { bad: [2, 3, 4] })
      yield draw('Candidate 6 has 5 votes, spread over the list. That is more than half.', { good: [0, 1, 5, 7, 8] })
      yield draw('Asked for is the number of this candidate: 6.', { good: [0, 1, 5, 7, 8] })
    },
  },
  hidden: [
    { name: 'One vote', in: { votes: [3] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'All agree', in: { votes: [4, 4, 4, 4] }, breaks: 'Code that only comes to a result when two different votes meet.' },
    { name: 'The winner comes last', in: { votes: [1, 2, 9, 9, 9] }, breaks: 'Code that keeps its first guess: votes that come later have to be able to overturn it.' },
    { name: 'The winner comes first', in: { votes: [9, 9, 9, 1, 2] }, breaks: 'Code that takes the last candidate it has seen. The last votes went to others.' },
    { name: 'Every other vote', in: { votes: [5, 1, 5, 2, 5, 3, 5] }, breaks: 'Code that takes the middle without sorting.', catches: ['Takes the middle without sorting'] },
    { name: 'The loser leads at first', in: { votes: [7, 7, 3, 3, 3] }, breaks: 'Code that rounds the half down and is content with that, or that takes the first candidate that comes twice.', catches: ['Takes the first candidate that comes twice', 'Rounds the half down and is content with that'] },
    { name: 'The others stand together', in: { votes: [8, 8, 1, 1, 1, 8, 8] }, breaks: 'Code that takes the candidate with the longest row.', catches: ['Takes the candidate with the longest row', 'Takes the middle without sorting'] },
    { name: 'A row of two in the middle', in: { votes: [4, 9, 9, 4, 4] }, breaks: 'Code that takes the candidate with the longest row, or that takes the first candidate that comes twice.', catches: ['Takes the candidate with the longest row', 'Takes the middle without sorting', 'Takes the first candidate that comes twice'] },
    { name: 'Candidate 0 wins', in: { votes: [0, 7, 0] }, breaks: 'Code that takes the middle without sorting.', catches: ['Takes the middle without sorting'] },
    { name: 'The largest number', in: { votes: [1000000, 0, 1000000] }, breaks: 'Code that takes the middle without sorting.', catches: ['Takes the middle without sorting'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Code that takes the middle without sorting.', catches: ['Takes the middle without sorting'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Count the votes of each one” runs out of time here in some languages.', catches: ['count-each: python, java, cpp'], near: ['count-each: js'] },
  ],
  random(r, n = r.int(1, 9)) {
    const top = n > 9 ? 1000000 : 8, winner = r.int(0, top), least = Math.floor(n / 2) + 1, more = r.chance(0.6) ? 0 : r.int(0, n - least)
    return { votes: r.shuffle(r.list(n, (i) => (i < least + more ? winner : r.int(0, top)))) }
  },
  worst: (n) => ({ votes: Array.from({ length: n }, (_, i) => (i < Math.ceil(n / 2) - 1 ? i + 1 : 0)) }),

  approaches: [
    {
      id: 'count-each',
      name: 'Count the votes of each one',
      time: 'O(n²)', space: 'O(1)',
      cost: 'In the worst case the winner stands behind half of the others, and for each of those the whole list is counted.',
      idea: 'Take the first vote and count how often its candidate occurs in the whole list. If that is more than half, you are done. Otherwise do the same for the next vote.',
      right: 'The winner stands somewhere in the list, so the loop comes to it, and for each candidate the count is complete. Two different values cannot both fill more than half, so the first one that passes the test is the only one.',
      use: 'Only for short lists. It is the definition turned into code.',
      views: { votes: { type: 'row', label: 'votes' } },
      *steps({ votes }) {
        const n = votes.length
        for (let i = 0; i < n; i++) {
          const x = votes[i], places = []
          yield { at: 'take', say: `Place ${i} holds a vote for ${x}. How many of the ${n} votes are for ${x}? Go through all of them.`, vars: { candidate: x, count: 0 }, votes: { cells: votes, tone: { now: [i] } } }
          for (let j = 0; j < n; j++) {
            if (votes[j] === x) places.push(j)
            yield { at: votes[j] === x ? ['count', 'match'] : 'count', say: votes[j] === x ? `Place ${j} is a vote for ${x}. That makes ${places.length}.` : `Place ${j} is a vote for ${votes[j]}, so it does not count here.`, vars: { candidate: x, count: places.length }, votes: { cells: votes, at: { vote: j }, tone: { pair: places, now: [j] } } }
          }
          const count = places.length
          if (2 * count > n) {
            yield { at: ['found', 'answer'], say: `${x} has ${count} of ${n} votes. That is more than half, so ${x} is the answer.`, vars: { candidate: x, count }, votes: { cells: votes, tone: { good: places } } }
            return x
          }
          yield { at: 'found', say: `${x} has ${count} of ${n} votes. That is not more than half, so try the next one.`, vars: { candidate: x, count }, votes: { cells: votes, tone: { bad: places } } }
        }
      },
      code: {
        python: `
def find_winner(votes):
    for candidate in votes:                 #@ take
        count = 0                           #@ take
        for vote in votes:                  #@ count
            if vote == candidate:           #@ count
                count += 1                  #@ match
        if 2 * count > len(votes):          #@ found
            return candidate                #@ answer
    return -1
`,
        js: `
function findWinner(votes) {
  for (const candidate of votes) {              //@ take
    let count = 0;                              //@ take
    for (const vote of votes) {                 //@ count
      if (vote === candidate) count++;          //@ count match
    }
    if (2 * count > votes.length) {             //@ found
      return candidate;                         //@ answer
    }
  }
  return -1;
}
`,
        java: `
class Solution {
  static int findWinner(int[] votes) {
    for (int candidate : votes) {               //@ take
      int count = 0;                            //@ take
      for (int vote : votes) {                  //@ count
        if (vote == candidate) count++;         //@ count match
      }
      if (2 * count > votes.length) {           //@ found
        return candidate;                       //@ answer
      }
    }
    return -1;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int findWinner(const vector<int>& votes) {
  int n = votes.size();
  for (int candidate : votes) {                 //@ take
    int count = 0;                              //@ take
    for (int vote : votes) {                    //@ count
      if (vote == candidate) count++;           //@ count match
    }
    if (2 * count > n) return candidate;        //@ found answer
  }
  return -1;
}
`,
      },
    },
    {
      id: 'count-in-a-map',
      name: 'Keep one counter per candidate',
      time: 'O(n)', space: 'O(n)',
      cost: 'One lookup per vote. If almost half of the votes go to different candidates, the map holds about n/2 counters.',
      idea: 'Walk through the votes once and keep a map from candidate to number of votes. After each vote, check the counter that has just grown. As soon as it is above half of all votes, the winner is known.',
      right: 'Each counter always equals the number of votes for its candidate read so far. Only the winner can get above half, and it does so at the latest with its last vote.',
      use: 'When you need the counts of all candidates anyway, or when it is not sure that anyone has more than half.',
      views: { votes: { type: 'row', label: 'votes' }, count: { type: 'map', label: 'count: candidate → votes' } },
      *steps({ votes }) {
        const count = new Map(), n = votes.length
        yield { at: 'begin', say: `No votes are read yet. ${Math.floor(n / 2) + 1} of ${n} are needed.`, vars: {}, votes: { cells: votes }, count: { pairs: count } }
        for (let i = 0; i < n; i++) {
          const x = votes[i], c = (count.get(x) ?? 0) + 1
          count.set(x, c)
          const won = 2 * c > n
          yield { at: won ? ['add', 'found'] : 'add', say: `${c === 1 ? `First vote for ${x}` : `Another vote for ${x}, that makes ${c}`}.${won ? ` More than half of ${n}: ${x} has won, the rest cannot change that.` : ''}`, vars: { i }, votes: { cells: votes, at: { i }, tone: won ? { good: placesOf(votes.slice(0, i + 1), x) } : { kept: range(0, i), now: [i] } }, count: { pairs: count, tone: { [won ? 'good' : 'now']: [x] } } }
          if (won) return x
        }
      },
      code: {
        python: `
def find_winner(votes):
    count = {}                                  #@ begin
    for vote in votes:
        count[vote] = count.get(vote, 0) + 1    #@ add
        if 2 * count[vote] > len(votes):        #@ add
            return vote                         #@ found
    return -1
`,
        js: `
function findWinner(votes) {
  const count = new Map();                      //@ begin
  for (const vote of votes) {
    const now = (count.get(vote) ?? 0) + 1;     //@ add
    count.set(vote, now);                       //@ add
    if (2 * now > votes.length) return vote;    //@ found
  }
  return -1;
}
`,
        java: `
import java.util.*;

class Solution {
  static int findWinner(int[] votes) {
    Map<Integer, Integer> count = new HashMap<>();    //@ begin
    for (int vote : votes) {
      int now = count.merge(vote, 1, Integer::sum);   //@ add
      if (2 * now > votes.length) return vote;        //@ found
    }
    return -1;
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

int findWinner(const vector<int>& votes) {
  int n = votes.size();
  unordered_map<int, int> count;                //@ begin
  for (int vote : votes) {
    int now = ++count[vote];                    //@ add
    if (2 * now > n) return vote;               //@ found
  }
  return -1;
}
`,
      },
    },
    {
      id: 'middle-after-sorting',
      name: 'Sort and take the middle',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting is all the work. The space is for a sorted copy, without which the given list would be changed.',
      idea: 'After sorting, equal votes stand together, so the votes of the winner are one block without a gap. A block that is longer than half of the list cannot avoid the middle, wherever it begins.',
      right: 'Suppose the block did not cover the middle. Then it would lie completely on one side of it, and one side has at most half of the places. But the block is longer than half, so it has to cover the middle.',
      use: 'When the list is sorted already: then one look at the middle is enough. Also the shortest version to write.',
      views: { votes: { type: 'row', label: 'votes' }, sorted: { type: 'row', label: 'sorted' } },
      *steps({ votes }) {
        const n = votes.length, sorted = [...votes].sort((a, b) => a - b), middle = Math.floor(n / 2), x = sorted[middle], block = placesOf(sorted, x)
        yield { at: 'sort', say: 'The votes of one candidate are spread over the whole list.', vars: {}, votes: { cells: votes }, sorted: { cells: Array(n).fill('') } }
        yield { at: 'sort', say: 'Sort a copy. Now equal votes stand side by side and form blocks.', vars: {}, votes: { cells: votes }, sorted: { cells: sorted } }
        yield { at: 'middle', say: `Place ${middle} is the middle. A block of more than half of all places cannot lie beside it.`, vars: { middle }, votes: { cells: votes }, sorted: { cells: sorted, at: { middle }, tone: { now: [middle] } } }
        yield { at: 'middle', say: `There is a ${x}. Its block goes from place ${block[0]} to ${block.at(-1)}, ${block.length} of ${n}. ${x} is the answer.`, vars: { middle }, votes: { cells: votes, tone: { good: placesOf(votes, x) } }, sorted: { cells: sorted, at: { middle }, tone: { good: block } } }
        return x
      },
      code: {
        python: `
def find_winner(votes):
    in_order = sorted(votes)              #@ sort
    return in_order[len(votes) // 2]      #@ middle
`,
        js: `
function findWinner(votes) {
  const inOrder = [...votes].sort((a, b) => a - b);   //@ sort
  return inOrder[Math.floor(votes.length / 2)];       //@ middle
}
`,
        java: `
import java.util.*;

class Solution {
  static int findWinner(int[] votes) {
    int[] inOrder = votes.clone();        //@ sort
    Arrays.sort(inOrder);                 //@ sort
    return inOrder[votes.length / 2];     //@ middle
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int findWinner(vector<int> votes) {
  sort(votes.begin(), votes.end());       //@ sort
  return votes[votes.size() / 2];         //@ middle
}
`,
      },
    },
    {
      id: 'pair-off',
      name: 'Pair off votes that disagree',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk with one comparison per vote. Two numbers are remembered, no matter how many candidates there are.',
      idea: [
        'Imagine that two voters who chose different candidates leave the room together. At most one of the two voted for the winner. So the winner, who had more than half, still has more than half of those who stay. In the end only votes for the winner can be left.',
        'In code this needs one `candidate` and one `count`: the votes for it that have not found an opponent yet. A vote for the candidate adds 1. Any other vote leaves together with one of them, so the count goes down by 1. When the count is 0, nobody is waiting, and the next vote becomes the candidate.',
      ],
      right: 'Every vote that left did so in a pair of two different votes, so at most half of the pairs’ votes were for the winner. If all votes for the winner had left, they would each have taken a different vote along, and there are not that many others. So some are left, and those who are left all have the same candidate.',
      use: 'When there is a winner for certain. If there may be none, count the votes of the last candidate in a second walk.',
      views: { votes: { type: 'row', label: 'votes' }, waiting: { type: 'stack', label: 'votes still without an opponent' } },
      *steps({ votes }) {
        const gone = [], open = []
        let candidate = null
        yield { at: 'begin', say: 'Nobody is waiting for an opponent yet.', vars: { candidate: '–', count: 0 }, votes: { cells: votes }, waiting: { cells: [] } }
        for (let i = 0; i < votes.length; i++) {
          const x = votes[i]
          if (!open.length) {
            candidate = x
            open.push(i)
            yield { at: 'fresh', say: `Nobody is waiting, so the vote for ${x} at place ${i} waits, and ${x} is the candidate now.`, vars: { candidate, count: 1 }, votes: { cells: votes, at: { i }, tone: { gone, now: [i] } }, waiting: { cells: open.map((k) => votes[k]), tone: { now: [0] } } }
          } else if (x === candidate) {
            open.push(i)
            yield { at: 'same', say: `Another ${x}. It cannot be paired with its own kind, so it waits too: ${open.length}.`, vars: { candidate, count: open.length }, votes: { cells: votes, at: { i }, tone: { gone, now: [i], kept: open.slice(0, -1) } }, waiting: { cells: open.map((k) => votes[k]), tone: { now: [open.length - 1] } } }
          } else {
            const other = open.pop()
            yield { at: 'pair', say: `${x} disagrees with ${candidate}. Both leave together, ${open.length || 'nobody'} ${open.length === 1 ? 'is' : open.length ? 'are' : 'is'} still waiting.`, vars: { candidate, count: open.length }, votes: { cells: votes, at: { i }, tone: { gone, kept: [...open], bad: [other, i] } }, waiting: { cells: open.map((k) => votes[k]) } }
            gone.push(other, i)
          }
        }
        yield { at: 'end', say: `All votes are read, and who is still waiting voted for ${candidate}. That is the winner.`, vars: { candidate, count: open.length }, votes: { cells: votes, tone: { gone, good: open } }, waiting: { cells: open.map((k) => votes[k]), tone: { good: open.map((_, k) => k) } } }
        return candidate
      },
      code: {
        python: `
def find_winner(votes):
    candidate, count = None, 0      #@ begin
    for vote in votes:
        if count == 0:
            candidate = vote        #@ fresh
            count = 1               #@ fresh
        elif vote == candidate:
            count += 1              #@ same
        else:
            count -= 1              #@ pair
    return candidate                #@ end
`,
        js: `
function findWinner(votes) {
  let candidate = null, count = 0;    //@ begin
  for (const vote of votes) {
    if (count === 0) {
      candidate = vote;               //@ fresh
      count = 1;                      //@ fresh
    } else if (vote === candidate) {
      count++;                        //@ same
    } else {
      count--;                        //@ pair
    }
  }
  return candidate;                   //@ end
}
`,
        java: `
class Solution {
  static int findWinner(int[] votes) {
    int candidate = 0, count = 0;     //@ begin
    for (int vote : votes) {
      if (count == 0) {
        candidate = vote;             //@ fresh
        count = 1;                    //@ fresh
      } else if (vote == candidate) {
        count++;                      //@ same
      } else {
        count--;                      //@ pair
      }
    }
    return candidate;                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int findWinner(const vector<int>& votes) {
  int candidate = 0, count = 0;     //@ begin
  for (int vote : votes) {
    if (count == 0) {
      candidate = vote;             //@ fresh
      count = 1;                    //@ fresh
    } else if (vote == candidate) {
      count++;                      //@ same
    } else {
      count--;                      //@ pair
    }
  }
  return candidate;                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the candidate with the longest row',
      js: `
function findWinner(votes) {
  let best = votes[0], longest = 1, run = 1;
  for (let i = 1; i < votes.length; i++) {
    run = votes[i] === votes[i - 1] ? run + 1 : 1;
    if (run > longest) { longest = run; best = votes[i]; }
  }
  return best;
}
`,
    },
    {
      name: 'Takes the middle without sorting',
      js: `
function findWinner(votes) {
  return votes[Math.floor(votes.length / 2)];
}
`,
    },
    {
      name: 'Takes the first candidate that comes twice',
      js: `
function findWinner(votes) {
  const seen = new Set();
  for (const vote of votes) {
    if (seen.has(vote)) return vote;
    seen.add(vote);
  }
  return votes[0];
}
`,
    },
    {
      name: 'Rounds the half down and is content with that',
      js: `
function findWinner(votes) {
  const count = new Map();
  for (const vote of votes) count.set(vote, (count.get(vote) ?? 0) + 1);
  for (const [vote, n] of count) if (n >= Math.floor(votes.length / 2)) return vote;
  return -1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking for the longest row', text: 'Votes for the winner need not stand together. What counts is how many there are, not how they lie.', wrong: 'Takes the candidate with the longest row', shows: { votes: [8, 1, 1, 8, 8] } },
    { title: 'Taking the middle of the unsorted list', text: 'Only after sorting do the votes of the winner form a block that has to cover the middle.', wrong: 'Takes the middle without sorting', shows: { votes: [5, 1, 5] } },
    { title: 'Rounding half of an odd number', text: 'Half of 5 votes is 2.5, so 2 votes are not enough. Compare `2 * count > n` and nothing has to be rounded.', wrong: 'Rounds the half down and is content with that', shows: { votes: [5, 8, 5, 8, 8] } },
    { title: 'Trusting the last candidate without a winner', text: 'Pairing off always leaves some name, also for 1, 2, 3, where nobody has more than half. If a winner is not promised, count once more.' },
  ],
  questions: [
    { q: 'What is the Boyer-Moore majority vote?', a: 'The way with one candidate and one counter, found by Robert Boyer and J Moore. It reads the votes once and needs the same small memory for ten votes and for ten million.' },
    { q: 'Why does the candidate change on the way, although there is a winner?', a: 'The start of a list says nothing about the whole. In the first sample two votes for 2 cancel the two for 6, and the fifth vote makes 2 the candidate. But from there on 6 still has 3 of the 5 votes, so it comes back.' },
    { q: 'Is `count` the number of votes for the winner?', a: 'No. It is the number of votes that have not been paired off at this moment. In the first sample it ends at 1, although the winner has 5 votes.' },
    { q: 'What if exactly half of the votes are enough?', a: 'Then pairing off no longer works: in 4, 4, 7, 7 all votes leave in pairs. Use the map and check for at least half.' },
    { q: 'Can it find everyone with more than a third of the votes?', a: 'Yes, with two candidates and two counters. Three votes for three different people leave together. In the end up to two candidates remain, and a second walk counts them.' },
  ],
  related: ['pair-with-given-sum'],
}
