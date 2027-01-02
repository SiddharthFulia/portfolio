const range = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const YEAR = 4503599627370495
// The weeks of a member as a list of zeros and ones, week 1 first
const calendar = (x, width) => range(width).map((i) => Math.floor(x / 2 ** i) % 2)
const widthOf = (members) => Math.max(4, Math.max(...members).toString(2).length)
const and = (a, b) => Number(BigInt(a) & BigInt(b))
// Up to 13 weeks are one row. A whole year is drawn in four rows of a quarter each.
function year(cells, tone = {}) {
  const wide = Math.min(13, cells.length), at = (i) => [Math.floor(i / wide), i % wide]
  return {
    rows: range(Math.ceil(cells.length / wide)).map((r) => range(wide).map((c) => cells[r * wide + c] ?? '')),
    top: range(wide).map((c) => c + 1), left: range(Math.ceil(cells.length / wide)).map((r) => (cells.length > wide ? `+${r * wide}` : 'week')),
    tone: Object.fromEntries(Object.entries(tone).map(([name, list]) => [name, list.filter((i) => i >= 0 && i < cells.length).map(at)])),
  }
}
function streak(x) {
  let length = 0
  for (let left = BigInt(x); left > 0n; left &= left >> 1n) length++
  return length
}
const weeks = (n) => `${n} ${n === 1 ? 'week' : 'weeks'}`

export default {
  rank: 27004,
  title: 'Longest streak at the gym',
  also: ['longest row of ones in a number', 'longest run of ones in binary', 'maximum consecutive one bits', 'longest streak in a bit mask'],
  level: 'easy',
  sections: ['sliding-window'],
  parts: { bits: 'counting-bits', 'sliding-window': 'longest-window' },
  tags: ['bit tricks', 'counting'],
  topics: [],
  about: 'A single number says in which weeks of the year a member came to the gym. Find the longest streak without a missed week.',

  task: [
    'A gym remembers for each of its `members` in which of the 52 weeks of a year he or she came. To save room, this is a single number in base two: week 1 counts 1, week 2 counts 2, week 3 counts 4, and so on up to week 52. Who came in weeks 1 and 4 has the number 1 + 8 = 9.',
    'At the end of the year everybody gets a letter with the longest streak: the largest number of weeks in a row in which the member came every week.',
    'Return these lengths in the order of the list. For somebody who never came it is 0.',
  ],
  call: {
    name: 'longestStreaks',
    takes: { members: { type: 'long[]', label: 'Weeks of each member', min: 0, max: YEAR, least: 1, upTo: 50000, most: 6 } },
    gives: 'int[]',
  },
  examples: [
    { in: { members: [93, 9, 0] }, out: [3, 1, 0], why: '93 is 1011101 in base two: week 1, then weeks 3, 4 and 5, then week 7. The second member came in weeks 1 and 4, and the third one never.' },
    { in: { members: [108, 1023] }, out: [2, 10], why: '108 is 1101100: twice two weeks in a row. 1023 has ten ones side by side.' },
  ],
  limits: [
    { is: '1 to 50,000 members', so: 'With 52 weeks each that are 2.6 million weeks. You may look at every single one.' },
    { is: 'Numbers from 0 to 4,503,599,627,370,495', so: 'The largest is 2⁵² − 1, somebody who was always there. Take 64 bits. In JavaScript `&` cuts to 32 bits, so divide by 2 or use `BigInt`.' },
  ],
  hints: [
    'The remainder by 2 tells whether the member came in week 1. Divide by 2, rounded down, and the next week is in front.',
    'Keep two numbers: how long the present streak is, and how long the longest one has been. A missed week sets only the first one back.',
    'Another way: lay the number over itself, moved by one place. What is left of a streak when a week only counts if the next one is there as well?',
  ],
  asks: {
    views: { year: { type: 'grid', label: 'weeks of one member' } },
    *steps() {
      const first = calendar(93, 7)
      yield { say: '93 = 64 + 16 + 8 + 4 + 1. So this member came in the weeks 1, 3, 4, 5 and 7.', year: year(first, { now: [0, 2, 3, 4, 6] }) }
      yield { say: 'The streaks are 1, 3 and 1 weeks long. The longest one counts, so the answer is 3.', year: year(first, { good: [2, 3, 4], gone: [1, 5] }) }
      yield { say: '9 = 8 + 1: weeks 1 and 4. Two weeks, but not in a row, so the answer is 1.', year: year(calendar(9, 7), { good: [0, 3] }) }
      yield { say: '0 is somebody who never came. The answer is 0.', year: year(calendar(0, 7), { gone: range(7) }) }
    },
  },
  hidden: [
    { name: 'Never there', in: { members: [0] }, breaks: 'Beginning to count at 1. Without a single week there is no streak either.', catches: ['Begins to count at one'] },
    { name: 'Only week 1', in: { members: [1, 2] }, breaks: 'Mixing up 0 and 1. One week alone is a streak of one.' },
    { name: 'Every week of the year', in: { members: [4503599627370495] }, breaks: 'Waiting for a missed week before the streak is written down. Here none comes. And all 52 weeks have to be looked at.', catches: ['Writes a streak down only when it ends', 'Works with 32 bits only', 'Looks at 51 weeks only'] },
    { name: 'Only the last week', in: { members: [2251799813685248, 3] }, breaks: 'Ending one week too early. Week 52 is a part of the year.', catches: ['Looks at 51 weeks only', 'Works with 32 bits only'] },
    { name: 'A streak until the end of the year', in: { members: [4362862139022336] }, breaks: 'The same with a shorter streak before it: three weeks in spring, and then the last five of the year.', catches: ['Writes a streak down only when it ends', 'Works with 32 bits only', 'Looks at 51 weeks only'] },
    { name: 'The longest one comes first', in: { members: [1136] }, breaks: 'Returning the last streak. Weeks 5 to 7 are three in a row, and week 11 stands alone.', catches: ['Returns the last streak', 'Counts all weeks'] },
    { name: 'Around week 32', in: { members: [2147483648, 4294967295, 4294967296, 68182605824] }, breaks: 'Calculating with 32 bits. Week 32 would become a sign, and everything from week 33 on would be lost.', catches: ['Works with 32 bits only'] },
    { name: 'Two with the same weeks', in: { members: [60, 0, 60, 5] }, breaks: 'Keeping the streak of the member before. Each one begins again at 0, also the one in between who never came.', catches: ['Keeps the best of the member before', 'Begins to count at one'] },
    { name: 'Every second week', in: { members: [1501199875790165, 3002399751580330] }, breaks: 'Counting the weeks. They came 26 times, but never twice in a row.', catches: ['Counts all weeks'] },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'Any mistake that shows only in some numbers. 50,000 members with all kinds of weeks are in this list.', catches: ['Counts all weeks', 'Returns the last streak', 'Works with 32 bits only', 'Keeps the best of the member before'] },
    { name: 'Largest size, hardly a week missed', size: 50000, make: (r, n) => ({ members: r.list(n, () => YEAR - 2 ** r.int(0, 51)) }), breaks: 'Streaks over half the year and more. Everybody has missed just one week, sometimes the first or the last.', catches: ['Writes a streak down only when it ends', 'Works with 32 bits only', 'Looks at 51 weeks only'] },
  ],
  random: (r, n) => ({ members: n ? r.list(n, () => r.int(0, YEAR)) : r.list(r.int(1, 6), () => r.int(0, r.pick([15, 127, 1023]))) }),

  approaches: [
    {
      id: 'week-by-week',
      name: 'Week by week',
      time: 'O(n · w)', space: 'O(1)', growth: false,
      cost: 'w is the number of weeks, at most 52. For 50,000 members that are 2.6 million short steps, which is nothing for any language. Besides the answer only two numbers are kept.',
      idea: [
        'Look at the weeks one after the other. The remainder by 2 is the present week, and dividing by 2 brings the next one.',
        'If the member came, the present streak gets one longer, and if it is the longest so far, write that down at once. If not, the streak starts again at 0.',
        'When the number has become 0, no further week is left in which the member came.',
      ],
      right: 'After each week `run` is the length of the streak that ends just there, because a missed week sets it to 0 and any other adds one. Every streak ends at some week, and there `best` has looked at it. So `best` is the longest of all.',
      use: 'Works the same way for lists, texts and everything else that is read from front to back.',
      views: { year: { type: 'grid', label: 'weeks of this member' }, result: { type: 'row', label: 'longest streak of each member' } },
      *steps({ members }) {
        const width = widthOf(members), result = []
        const done = (tone = {}) => ({ cells: members.map((_, i) => result[i] ?? ''), tone })
        for (const [m, number] of members.entries()) {
          const cells = calendar(number, width)
          let left = number, best = 0, run = 0
          yield { at: 'begin', say: `Member ${m} has the number ${number}. Begin with no streak at all.`, vars: { best, run }, year: year(cells), result: done({ now: [m] }) }
          for (let w = 0; left > 0; w++) {
            const there = left % 2 === 1, longer = there && run + 1 > best
            run = there ? run + 1 : 0
            best = Math.max(best, run)
            yield { at: there ? 'there' : 'away', say: there ? `Week ${w + 1}: there. The streak is ${weeks(run)} long${longer ? ', the longest so far' : ''}.` : `Week ${w + 1}: missed. The streak begins again at 0.`, vars: { best, run }, year: year(cells, there ? { now: range(run).map((i) => w - i), gone: range(w - run + 1) } : { bad: [w], gone: range(w) }), result: done({ now: [m] }) }
            left = Math.floor(left / 2)
          }
          result.push(best)
          yield { at: 'next', say: number ? `No more weeks. The longest streak of member ${m} is ${weeks(best)}.` : `The number is 0, so there is no week to look at. The answer is 0.`, vars: { best, run }, year: year(cells), result: done({ good: [m] }) }
        }
        yield { at: 'end', say: 'Everybody has an answer.', vars: {}, year: year(calendar(members.at(-1), width)), result: done({ good: range(members.length) }) }
        return result
      },
      code: {
        python: `
def longest_streaks(members):
    result = []
    for weeks in members:
        best = run = 0                           #@ begin
        while weeks > 0:
            if weeks % 2 == 1:
                run += 1                         #@ there
                best = max(best, run)            #@ there
            else:
                run = 0                          #@ away
            weeks //= 2
        result.append(best)                      #@ next
    return result                                #@ end
`,
        js: `
function longestStreaks(members) {
  const result = [];
  for (let weeks of members) {
    let best = 0, run = 0;                       //@ begin
    while (weeks > 0) {
      if (weeks % 2 === 1) {
        run++;                                   //@ there
        best = Math.max(best, run);              //@ there
      } else {
        run = 0;                                 //@ away
      }
      weeks = Math.floor(weeks / 2);
    }
    result.push(best);                           //@ next
  }
  return result;                                 //@ end
}
`,
        java: `
class Solution {
  static int[] longestStreaks(long[] members) {
    int[] result = new int[members.length];
    for (int i = 0; i < members.length; i++) {
      long weeks = members[i];
      int best = 0, run = 0;                     //@ begin
      while (weeks > 0) {
        if (weeks % 2 == 1) {
          run++;                                 //@ there
          best = Math.max(best, run);            //@ there
        } else {
          run = 0;                               //@ away
        }
        weeks /= 2;
      }
      result[i] = best;                          //@ next
    }
    return result;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> longestStreaks(vector<long long>& members) {
  vector<int> result;
  for (long long weeks : members) {
    int best = 0, run = 0;                       //@ begin
    while (weeks > 0) {
      if (weeks % 2 == 1) {
        run++;                                   //@ there
        best = max(best, run);                   //@ there
      } else {
        run = 0;                                 //@ away
      }
      weeks /= 2;
    }
    result.push_back(best);                      //@ next
  }
  return result;                                 //@ end
}
`,
      },
    },
    {
      id: 'lay-it-over-itself',
      name: 'Lay the number over itself',
      time: 'O(n · s)', space: 'O(1)', growth: false,
      cost: 's is the length of the longest streak. Each round makes all streaks one week shorter at the same time, so there are as many rounds as the longest one has weeks. For most members that are four or five, not 52.',
      idea: [
        'Move the number by one place and take the AND with the number itself. A week stays only if the week after it was there as well.',
        'Of each streak exactly the last week disappears. A streak of three becomes two, a single week is gone.',
        'Repeat this until nothing is left, and count the rounds. That is the length of the longest streak.',
      ],
      right: 'In a streak every week except the last one has its next week beside it, so all but the last one stay. Two streaks can never grow together, because weeks only disappear. So after k rounds a streak of length s has s − k weeks left, and the number becomes 0 exactly after as many rounds as the longest streak has weeks.',
      use: 'The one to write down when the ones already sit in a number. One step handles all places at once.',
      views: { year: { type: 'grid', label: 'weeks that are left' }, result: { type: 'row', label: 'longest streak of each member' } },
      *steps({ members }) {
        const width = widthOf(members), result = []
        const done = (tone = {}) => ({ cells: members.map((_, i) => result[i] ?? ''), tone })
        // Short numbers show all three rows: the number, the number moved by one week, and what both have
        const three = (x, moved, both) => {
          const rows = [x, moved, both].map((v) => (v === null ? range(width).map(() => '') : calendar(v, width)))
          return { rows, top: range(width).map((c) => c + 1), left: ['weeks', 'moved', 'AND'], tone: both === null ? {} : { good: range(width).filter((c) => rows[2][c]).map((c) => [2, c]), gone: range(width).filter((c) => rows[0][c] && !rows[2][c]).map((c) => [0, c]) } }
        }
        const draw = (x, moved, both) => (width <= 13 ? three(x, moved, both) : year(calendar(both ?? x, width), { good: both === null ? [] : range(width).filter((i) => calendar(both, width)[i]) }))
        for (const [m, number] of members.entries()) {
          let left = number, length = 0
          yield { at: 'begin', say: `Member ${m} has the number ${number}.${number ? '' : ' Nothing is there from the start.'}`, vars: { length }, year: draw(left, null, null), result: done({ now: [m] }) }
          while (left > 0) {
            const old = left, moved = Math.floor(left / 2)
            left = and(old, moved)
            length++
            yield { at: 'lay', say: `${old} AND ${moved} = ${left}. ${left ? 'The last week of every streak is gone, and something is left.' : `Nothing is left after ${length === 1 ? 'one round' : `${length} rounds`}.`}`, vars: { length }, year: draw(old, moved, left), result: done({ now: [m] }) }
          }
          result.push(length)
          yield { at: 'next', say: number ? `The longest streak of member ${m} is ${weeks(length)}, one for each round.` : 'No round at all, so the answer is 0.', vars: { length }, year: draw(number, null, null), result: done({ good: [m] }) }
        }
        yield { at: 'end', say: 'All members are done.', vars: {}, year: draw(members.at(-1), null, null), result: done({ good: range(members.length) }) }
        return result
      },
      code: {
        python: `
def longest_streaks(members):
    result = []
    for weeks in members:
        length = 0                               #@ begin
        while weeks > 0:
            weeks &= weeks >> 1                  #@ lay
            length += 1                          #@ lay
        result.append(length)                    #@ next
    return result                                #@ end
`,
        js: `
function longestStreaks(members) {
  return members.map((number) => {
    let weeks = BigInt(number), length = 0;      //@ begin
    while (weeks > 0n) {
      weeks &= weeks >> 1n;                      //@ lay
      length++;                                  //@ lay
    }
    return length;                               //@ next end
  });
}
`,
        java: `
class Solution {
  static int[] longestStreaks(long[] members) {
    int[] result = new int[members.length];
    for (int i = 0; i < members.length; i++) {
      long weeks = members[i];
      int length = 0;                            //@ begin
      while (weeks > 0) {
        weeks &= weeks >> 1;                     //@ lay
        length++;                                //@ lay
      }
      result[i] = length;                        //@ next
    }
    return result;                               //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> longestStreaks(vector<long long>& members) {
  vector<int> result;
  for (long long weeks : members) {
    int length = 0;                              //@ begin
    while (weeks > 0) {
      weeks &= weeks >> 1;                       //@ lay
      length++;                                  //@ lay
    }
    result.push_back(length);                    //@ next
  }
  return result;                                 //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Counts all weeks',
      js: `
function longestStreaks(members) {
  return members.map((weeks) => {
    let count = 0;
    for (; weeks > 0; weeks = Math.floor(weeks / 2)) count += weeks % 2;
    return count;
  });
}
`,
    },
    {
      name: 'Writes a streak down only when it ends',
      js: `
function longestStreaks(members) {
  return members.map((weeks) => {
    let best = 0, run = 0;
    for (; weeks > 0; weeks = Math.floor(weeks / 2)) {
      if (weeks % 2 === 1) run++;
      else {
        best = Math.max(best, run);
        run = 0;
      }
    }
    return best;
  });
}
`,
    },
    {
      name: 'Returns the last streak',
      js: `
function longestStreaks(members) {
  return members.map((weeks) => {
    let run = 0;
    for (; weeks > 0; weeks = Math.floor(weeks / 2)) run = weeks % 2 === 1 ? run + 1 : 0;
    return run;
  });
}
`,
    },
    {
      name: 'Works with 32 bits only',
      js: `
function longestStreaks(members) {
  return members.map((weeks) => {
    let length = 0;
    for (let left = weeks | 0; left !== 0; left &= left << 1) length++;
    return length;
  });
}
`,
    },
    {
      name: 'Keeps the best of the member before',
      js: `
function longestStreaks(members) {
  let best = 0;
  return members.map((weeks) => {
    let run = 0;
    for (; weeks > 0; weeks = Math.floor(weeks / 2)) {
      run = weeks % 2 === 1 ? run + 1 : 0;
      best = Math.max(best, run);
    }
    return best;
  });
}
`,
    },
    {
      name: 'Begins to count at one',
      js: `
function longestStreaks(members) {
  return members.map((number) => {
    let weeks = BigInt(number), length = 1;
    while ((weeks &= weeks >> 1n) > 0n) length++;
    return length;
  });
}
`,
    },
    {
      name: 'Looks at 51 weeks only',
      js: `
function longestStreaks(members) {
  return members.map((weeks) => {
    let best = 0, run = 0;
    for (let w = 1; w < 52; w++) {
      run = weeks % 2 === 1 ? run + 1 : 0;
      best = Math.max(best, run);
      weeks = Math.floor(weeks / 2);
    }
    return best;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Waiting for the end of a streak', text: 'If you compare with the best only after a missed week, the last streak is never compared: when it is over, the number is 0 and the loop ends. Compare after every week that counts.', wrong: 'Writes a streak down only when it ends', shows: { members: [7] } },
    { title: 'Counting instead of measuring', text: 'The number of ones says how often somebody came. For a streak they have to stand side by side.', wrong: 'Counts all weeks', shows: { members: [21] } },
    { title: 'One number for all members', text: 'If `best` stands outside of the loop over the members, the record of one goes on to all who come after. It belongs inside.', wrong: 'Keeps the best of the member before', shows: { members: [12, 1] } },
    { title: 'Bits beyond 32', text: 'In JavaScript `x & (x >> 1)` first cuts x to 32 bits, so everything after week 32 is lost. In Java and C++ the same happens with `int`. Small examples do not show it.' },
  ],
  questions: [
    { q: 'Does it matter in which direction I move the number?', a: 'Not for the result. To the right the last week of each streak disappears, to the left the first one. To the left the number gets one place longer, so with all 64 bits in use something could fall out at the top. To the right that cannot happen.' },
    { q: 'How do I find out in which week the longest streak begins?', a: 'With the second way, remember the number before the last round. Its ones stand exactly at the first week of each streak of the largest length. Count the zeros at its end in base two and add 1: that is the week in which the earliest one begins.' },
    { q: 'Can it be done in even fewer rounds?', a: 'Yes. Moving by 1, then by 2, then by 4 makes the test for 2, 4 and 8 weeks in three rounds, and from there the exact length is found like in a binary search. For 52 weeks it is hardly worth it.' },
    { q: 'And if a streak may go on from week 52 to week 1?', a: 'Then the year is a ring. Either put the 52 weeks behind themselves once more and stop at 52, or add the streak at the beginning to the one at the end and compare that as well.' },
  ],
  related: ['how-many-ones-in-base-two', 'longest-run-of-ones-with-k-flips', 'longest-stretch-without-shared-bits', 'swap-places-without-a-third-one'],
}
