const span = (a, b) => (a === b ? `day ${a}` : `days ${a} to ${b}`)
const big = (text) => text.replace(/^./, (c) => c.toUpperCase())
const word = (first, last, [a, b]) => (b < first || last < a ? 'outside' : first <= a && b <= last ? 'inside' : 'partly')
const TONE = { inside: 'good', partly: 'pair', outside: 'gone' }
// Every block as a bar, one line each. Day d fills the room from d to d + 1, so the question ends at last + 1.
function picture(first, last, blocks) {
  return (words, extra = {}, more) => {
    const tone = {}
    words.forEach((w, i) => { if (w) (tone[TONE[w]] ??= []).push(i) })
    for (const [t, list] of Object.entries(extra)) tone[t] = [...(tone[t] ?? []), ...list]
    const bars = blocks.map(([a, b]) => [a, b + 1, a === b ? `${a}` : `${a}–${b}`])
    return { bars: more ? [...bars, more] : bars, row: [...bars.keys(), ...(more ? [blocks.length] : [])], tone, at: { begins: first, ends: last + 1 } }
  }
}
const VIEWS = { blocks: { type: 'intervals', label: 'the blocks, and the asked days between the lines' } }

export default {
  rank: 28001,
  title: 'Outside, partly or fully inside',
  also: ['segment tree node overlap cases', 'total overlap partial overlap no overlap', 'range contains range'],
  level: 'easy',
  sections: ['arrays'],
  parts: { 'range-queries': 'first-steps' },
  tags: ['segment tree', 'intervals'],
  topics: ['segment-trees'],
  about: 'Totals of whole blocks of days are ready. For a range of days, say which of them can be used as they are, which not, and which in part.',

  task: [
    'A counter beside a cycle path adds up how many bikes pass. Its memory holds the totals of many blocks of days, long ones and short ones. `blocks[i]` is `[a, b]`, a block that begins with day `a` and ends with day `b`, both included.',
    'Somebody wants to know how many bikes came from day `first` to day `last`, again both included. Return one word for each block, in the same order:',
    '`inside` when all its days are asked for, so its total can be used as it is. `outside` when none of its days is asked for. `partly` when some are and some are not. These three cases are all that a node of a segment tree ever has to tell apart.',
  ],
  call: {
    name: 'judgeBlocks',
    takes: {
      first: { type: 'int', label: 'First day asked for', min: 0, max: 1000000000 },
      last: { type: 'int', label: 'Last day asked for', min: 0, max: 1000000000, most: 16 },
      blocks: { type: 'int[][]', label: 'Blocks (first day, last day)', min: 0, max: 1000000000, least: 1, upTo: 100000, most: 8 },
    },
    gives: 'string[]',
    valid({ first, last, blocks }) {
      if (first > last) return 'The question ends before it begins.'
      for (const block of blocks) {
        if (block.length !== 2) return 'A block has two numbers, its first and its last day.'
        if (block[0] > block[1]) return `The block ${block.join(' to ')} ends before it begins.`
      }
      return undefined
    },
  },
  examples: [
    { in: { first: 4, last: 9, blocks: [[0, 11], [0, 5], [6, 8], [9, 9], [3, 3], [9, 11]] }, out: ['partly', 'partly', 'inside', 'inside', 'outside', 'partly'], why: 'The first block reaches beyond the question on both sides. 0 to 5 shares days 4 and 5 with it, 9 to 11 only day 9. Day 3 ends just before the question begins.' },
    { in: { first: 7, last: 7, blocks: [[6, 7], [7, 7], [8, 10]] }, out: ['partly', 'inside', 'outside'], why: 'Only one day is asked for. The block 6 to 7 has it, but day 6 as well.' },
    { in: { first: 2, last: 9, blocks: [[2, 9], [1, 9], [2, 10], [3, 8]] }, out: ['inside', 'partly', 'partly', 'inside'], why: 'The first block is the question itself. One more day on either side is enough to make it `partly`.' },
  ],
  limits: [
    { is: '1 to 100,000 blocks', so: 'Each block has to be judged in a few steps.' },
    { is: 'Days from 0 to 1,000,000,000', so: 'A single block can have a billion days, far too many to go through one by one.' },
  ],
  hints: [
    'Draw the question as a line from 4 to 9, and below it a few blocks. In how many ways can a block lie outside?',
    'Is a block outside when neither of its two ends is asked for? Try the block from 0 to 11.',
    'A block is outside when it ends before the first asked day or begins after the last one. And it is inside when both of its ends lie in the question. What is left?',
  ],
  asks: {
    views: VIEWS,
    *steps({ first, last, blocks }) {
      const draw = picture(first, last, blocks), words = blocks.map((b) => word(first, last, b)), only = (...list) => words.map((w, i) => (list.includes(i) ? w : undefined))
      yield { say: 'Six blocks of days. Of each one the counter knows the total. Days 4 to 9 are asked for, everything between the two lines.', blocks: draw([]) }
      yield { say: 'Days 6 to 8 are all asked for, and so is day 9. Their totals can be used as they are: inside.', blocks: draw(only(2, 3)) }
      yield { say: 'Day 3 is over before the question begins. Its total is of no use here: outside.', blocks: draw(only(2, 3, 4)) }
      yield { say: 'Days 4 and 5 of this block are asked for, days 0 to 3 are not. Its total is too much: partly.', blocks: draw(only(1, 2, 3, 4)) }
      yield { say: 'Neither day 0 nor day 11 is asked for. Still this block is not outside, because six of its days are.', blocks: draw(only(1, 2, 3, 4), { bad: [0] }) }
      yield { say: 'One word for each block, in the order of the list: partly, partly, inside, inside, outside, partly.', blocks: draw(words) }
    },
  },
  hidden: [
    { name: 'One day, one block', in: { first: 3, last: 3, blocks: [[3, 3]] }, breaks: 'Working out the length without the + 1. From day 3 to day 3 that gives 0, and the block seems to lie outside.', catches: ['Forgets that both ends count'] },
    { name: 'A block around everything', in: { first: 40, last: 60, blocks: [[0, 100]] }, breaks: 'Looking only at the two ends of the block. Neither day 0 nor day 100 is asked for, but all days of the question lie in it.', catches: ['Looks only at the ends of the block', 'Asks it the wrong way round'] },
    { name: 'Right beside each other', in: { first: 10, last: 19, blocks: [[0, 9], [20, 29]] }, breaks: 'Taking neighbours for an overlap. Day 9 and day 10 are two different days, so both blocks are outside.' },
    { name: 'One day in common', in: { first: 10, last: 19, blocks: [[0, 10], [19, 30]] }, breaks: 'Writing “smaller or equal” in the test for outside. Each block shares one day with the question.', catches: ['Takes a common end for outside', 'Forgets that both ends count'] },
    { name: 'Flush with the ends', in: { first: 6, last: 11, blocks: [[6, 11], [6, 8], [9, 11]] }, breaks: 'Asking for a block that begins later and ends earlier than the question. These three lie flush with an end and are still inside.', catches: ['Wants room on both sides'] },
    { name: 'One day too many', in: { first: 6, last: 11, blocks: [[5, 11], [6, 12], [5, 12]] }, breaks: 'Testing whether the question lies in the block. It does each time, but then the total of the block has a day too many.', catches: ['Asks it the wrong way round'] },
    { name: 'The days at the edge', in: { first: 0, last: 0, blocks: [[0, 0], [0, 1], [1, 1], [0, 30]] }, breaks: 'Code that treats day 0 as “nothing”. It is a day like all others, and here it is the only one that is asked for.', catches: ['Takes a common end for outside', 'Wants room on both sides'] },
    { name: 'The very last day', in: { first: 1000000000, last: 1000000000, blocks: [[999999990, 1000000000], [1000000000, 1000000000], [999999990, 999999999]] }, breaks: 'Calling a day outside because it is an end of the block and an end of the question at once. There is no later day to compare it with.', catches: ['Takes a common end for outside', 'Forgets that both ends count'] },
    { name: 'Largest size, very long blocks', size: 100000, make: (r, n) => ({ first: 1000, last: 999999000, blocks: Array.from({ length: n }, (_, i) => [i % 2000, 1000000000 - ((i * 7) % 2000)]) }), breaks: 'Going through the days of a block. 100,000 blocks of nearly a billion days each are 100 trillion steps.', catches: ['day-by-day', 'Asks it the wrong way round'] },
    { name: 'Largest size, single days', size: 100000, make: (r, n) => ({ first: n >> 2, last: 3 * (n >> 2), blocks: Array.from({ length: n }, (_, i) => [i, i]) }), breaks: 'A single day at the very end of the question. Of 100,000 blocks only two show that mistake.', catches: ['Takes a common end for outside', 'Wants room on both sides'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Any case that was forgotten. Blocks lie before, behind, inside, around and across both ends of the question.', catches: ['day-by-day', 'Looks only at the ends of the block'] },
  ],
  random: (r, n = 0) => {
    const top = n ? 1000000000 : 12, pair = () => [r.int(0, top), r.int(0, top)].sort((x, y) => x - y), [first, last] = pair()
    return { first, last, blocks: r.list(n || r.int(1, 6), pair) }
  },
  worst: (n) => ({ first: 10, last: 2 * n, blocks: Array.from({ length: n }, (_, i) => [i, i + 20]) }),

  approaches: [
    {
      id: 'day-by-day',
      name: 'Go through the days of each block',
      time: 'O(n · d)', space: 'O(1)',
      growth: false,
      cost: 'With n blocks of d days each that is n · d looks. For blocks of a month it does not matter. For a single block with a billion days it takes seconds.',
      idea: [
        'Take one block after the other and count how many of its days are asked for.',
        'If none is, the block is outside. If the count is the same as the number of its days, it is inside. Anything between is partly.',
      ],
      right: 'The three words are defined by this very count: none of the days, all of the days, or some. Every day of the block is looked at once, so the count is right.',
      use: 'To check a quick test for mistakes at the ends. Compare the two on small random blocks.',
      views: VIEWS,
      *steps({ first, last, blocks }) {
        const draw = picture(first, last, blocks), words = []
        yield { at: 'begin', say: `Asked for: ${span(first, last)}, between the two lines. No block is judged yet.`, vars: { first, last }, blocks: draw(words) }
        for (const [i, [a, b]] of blocks.entries()) {
          const days = b - a + 1, asked = Math.max(0, Math.min(b, last) - Math.max(a, first) + 1), w = word(first, last, [a, b])
          words[i] = w
          yield { at: ['count', w], say: `${big(span(a, b))}: ${asked === 0 ? `${days === 1 ? 'this day is not' : `of these ${days} days none is`} asked for. Outside.` : asked === days ? `${days === 1 ? 'the only day is' : `all ${days} days are`} asked for. Inside.` : `${asked} of ${days} days ${asked === 1 ? 'is' : 'are'} asked for. Partly.`}`, vars: { a, b, asked }, blocks: draw(words) }
        }
        yield { at: 'end', say: 'All blocks have their word.', vars: {}, blocks: draw(words) }
        return words
      },
      code: {
        python: `
def judge_blocks(first, last, blocks):
    words = []                            #@ begin
    for a, b in blocks:
        asked = 0                         #@ count
        for day in range(a, b + 1):       #@ count
            if first <= day <= last:      #@ count
                asked += 1
        if asked == 0:
            words.append("outside")       #@ outside
        elif asked == b - a + 1:
            words.append("inside")        #@ inside
        else:
            words.append("partly")        #@ partly
    return words                          #@ end
`,
        js: `
function judgeBlocks(first, last, blocks) {
  const words = [];                                 //@ begin
  for (const [a, b] of blocks) {
    let asked = 0;                                  //@ count
    for (let day = a; day <= b; day++) {            //@ count
      if (first <= day && day <= last) asked++;     //@ count
    }
    if (asked === 0) words.push('outside');         //@ outside
    else if (asked === b - a + 1) words.push('inside');  //@ inside
    else words.push('partly');                      //@ partly
  }
  return words;                                     //@ end
}
`,
        java: `
class Solution {
  static String[] judgeBlocks(int first, int last, int[][] blocks) {
    String[] words = new String[blocks.length];     //@ begin
    for (int i = 0; i < blocks.length; i++) {
      int a = blocks[i][0], b = blocks[i][1];
      int asked = 0;                                //@ count
      for (int day = a; day <= b; day++) {          //@ count
        if (first <= day && day <= last) asked++;   //@ count
      }
      if (asked == 0) words[i] = "outside";         //@ outside
      else if (asked == b - a + 1) words[i] = "inside";  //@ inside
      else words[i] = "partly";                     //@ partly
    }
    return words;                                   //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<string> judgeBlocks(int first, int last, const vector<vector<int>>& blocks) {
  vector<string> words;                             //@ begin
  for (const vector<int>& block : blocks) {
    int a = block[0], b = block[1];
    int asked = 0;                                  //@ count
    for (int day = a; day <= b; day++) {            //@ count
      if (first <= day && day <= last) asked++;     //@ count
    }
    if (asked == 0) words.push_back("outside");     //@ outside
    else if (asked == b - a + 1) words.push_back("inside");  //@ inside
    else words.push_back("partly");                 //@ partly
  }
  return words;                                     //@ end
}
`,
      },
    },
    {
      id: 'length-in-common',
      name: 'Measure what both have in common',
      time: 'O(n)', space: 'O(1)',
      cost: 'One maximum, one minimum and a subtraction for each block, however many days it has.',
      idea: [
        'What a block and the question have in common is again a range of days. It begins at the later one of the two beginnings and ends at the earlier one of the two ends.',
        'Work out how many days that are. Zero or less means that there is no such range. If it is as many days as the block has, nothing of the block was cut off.',
      ],
      right: 'A day belongs to both exactly if it is not before either beginning and not behind either end. So the common days run from the larger beginning to the smaller end, and their number is end minus beginning plus 1. Comparing this number with 0 and with the length of the block gives the same answer as counting the days.',
      use: 'When the length matters as well, for example how many of the asked days a block covers.',
      views: VIEWS,
      *steps({ first, last, blocks }) {
        const draw = picture(first, last, blocks), words = []
        yield { at: 'begin', say: `The question runs from ${first} to ${last}. The bar at the bottom will show what a block has in common with it.`, vars: { first, last }, blocks: draw(words) }
        for (const [i, [a, b]] of blocks.entries()) {
          const from = Math.max(a, first), to = Math.min(b, last), common = to - from + 1, w = word(first, last, [a, b])
          words[i] = w
          yield {
            at: ['measure', w],
            say: `Later beginning ${from}, earlier end ${to}: ${common > 0 ? `${common} ${common === 1 ? 'day' : 'days'} in common. ${w === 'inside' ? 'That is the whole block.' : `The block has ${b - a + 1}.`}` : `the end comes first, so there is no day in common.`}`,
            vars: { from, to, common }, blocks: draw(words, common > 0 ? { now: [blocks.length] } : {}, common > 0 ? [from, to + 1, from === to ? `${from}` : `${from}–${to}`] : undefined),
          }
        }
        yield { at: 'end', say: 'Every block was measured once.', vars: {}, blocks: draw(words) }
        return words
      },
      code: {
        python: `
def judge_blocks(first, last, blocks):
    words = []                                       #@ begin
    for a, b in blocks:
        common = min(b, last) - max(a, first) + 1    #@ measure
        if common <= 0:
            words.append("outside")                  #@ outside
        elif common == b - a + 1:
            words.append("inside")                   #@ inside
        else:
            words.append("partly")                   #@ partly
    return words                                     #@ end
`,
        js: `
function judgeBlocks(first, last, blocks) {
  const words = [];                                             //@ begin
  for (const [a, b] of blocks) {
    const common = Math.min(b, last) - Math.max(a, first) + 1;  //@ measure
    if (common <= 0) words.push('outside');                     //@ outside
    else if (common === b - a + 1) words.push('inside');        //@ inside
    else words.push('partly');                                  //@ partly
  }
  return words;                                                 //@ end
}
`,
        java: `
class Solution {
  static String[] judgeBlocks(int first, int last, int[][] blocks) {
    String[] words = new String[blocks.length];               //@ begin
    for (int i = 0; i < blocks.length; i++) {
      int a = blocks[i][0], b = blocks[i][1];
      int common = Math.min(b, last) - Math.max(a, first) + 1;  //@ measure
      if (common <= 0) words[i] = "outside";                  //@ outside
      else if (common == b - a + 1) words[i] = "inside";      //@ inside
      else words[i] = "partly";                               //@ partly
    }
    return words;                                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

vector<string> judgeBlocks(int first, int last, const vector<vector<int>>& blocks) {
  vector<string> words;                                     //@ begin
  for (const vector<int>& block : blocks) {
    int a = block[0], b = block[1];
    int common = min(b, last) - max(a, first) + 1;          //@ measure
    if (common <= 0) words.push_back("outside");            //@ outside
    else if (common == b - a + 1) words.push_back("inside");  //@ inside
    else words.push_back("partly");                         //@ partly
  }
  return words;                                             //@ end
}
`,
      },
    },
    {
      id: 'compare-the-ends',
      name: 'Rule out both ways to be outside first',
      time: 'O(n)', space: 'O(1)',
      cost: 'At most four comparisons for each block, and no arithmetic at all. 100,000 blocks take less than a millisecond in a fast language.',
      idea: [
        'There are only two ways to be outside: the block is over before the question begins, or it begins after the question is over. Ask for these two first.',
        'Otherwise they share a day. Then ask whether the block begins no earlier and ends no later than the question. If so, it is inside. Whatever is still left is partly.',
      ],
      right: 'If a block neither ends before the question nor begins behind it, then the later of the two beginnings is not behind the earlier of the two ends, and that day belongs to both. So the first test finds exactly the blocks with nothing in common. The second one is the meaning of inside, written down for the two ends. Days between the ends need no test of their own.',
      use: 'Always. Every step of a segment tree begins with these lines: outside gives nothing, inside gives the stored value, partly goes on to the two children.',
      views: VIEWS,
      *steps({ first, last, blocks }) {
        const draw = picture(first, last, blocks), words = []
        yield { at: 'begin', say: `Two ends of the question, ${first} and ${last}, are compared with the two ends of each block.`, vars: { first, last }, blocks: draw(words) }
        for (const [i, [a, b]] of blocks.entries()) {
          const w = word(first, last, [a, b])
          words[i] = w
          const why = w === 'outside' ? (b < first ? `it ends at ${b}, before the question begins at ${first}. Outside.` : `it begins at ${a}, when the question is over. Outside.`)
            : w === 'inside' ? `${a} is not before ${first}, and ${b} is not behind ${last}. Inside.`
              : `not outside. But ${a < first ? `${a} comes before ${first}` : ''}${a < first && b > last ? ' and ' : ''}${b > last ? `${b} comes after ${last}` : ''}, so only partly.`
          yield { at: w === 'outside' ? ['miss'] : w === 'inside' ? ['miss', 'fits'] : ['miss', 'fits', 'rest'], say: `${big(span(a, b))}: ${why}`, vars: { a, b }, blocks: draw(words) }
        }
        yield { at: 'end', say: 'No day was counted. The ends were enough.', vars: {}, blocks: draw(words) }
        return words
      },
      code: {
        python: `
def judge_blocks(first, last, blocks):
    words = []                              #@ begin
    for a, b in blocks:
        if b < first or last < a:           #@ miss
            words.append("outside")
        elif first <= a and b <= last:      #@ fits
            words.append("inside")
        else:
            words.append("partly")          #@ rest
    return words                            #@ end
`,
        js: `
function judgeBlocks(first, last, blocks) {
  const words = [];                                             //@ begin
  for (const [a, b] of blocks) {
    if (b < first || last < a) words.push('outside');           //@ miss
    else if (first <= a && b <= last) words.push('inside');     //@ fits
    else words.push('partly');                                  //@ rest
  }
  return words;                                                 //@ end
}
`,
        java: `
class Solution {
  static String[] judgeBlocks(int first, int last, int[][] blocks) {
    String[] words = new String[blocks.length];               //@ begin
    for (int i = 0; i < blocks.length; i++) {
      int a = blocks[i][0], b = blocks[i][1];
      if (b < first || last < a) words[i] = "outside";        //@ miss
      else if (first <= a && b <= last) words[i] = "inside";  //@ fits
      else words[i] = "partly";                               //@ rest
    }
    return words;                                             //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<string> judgeBlocks(int first, int last, const vector<vector<int>>& blocks) {
  vector<string> words;                                           //@ begin
  for (const vector<int>& block : blocks) {
    int a = block[0], b = block[1];
    if (b < first || last < a) words.push_back("outside");        //@ miss
    else if (first <= a && b <= last) words.push_back("inside");  //@ fits
    else words.push_back("partly");                               //@ rest
  }
  return words;                                                   //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Looks only at the ends of the block',
      js: `
function judgeBlocks(first, last, blocks) {
  const asked = (day) => first <= day && day <= last;
  return blocks.map(([a, b]) => (asked(a) && asked(b) ? 'inside' : asked(a) || asked(b) ? 'partly' : 'outside'));
}
`,
    },
    {
      name: 'Takes a common end for outside',
      js: `
function judgeBlocks(first, last, blocks) {
  return blocks.map(([a, b]) => {
    if (b <= first || last <= a) return 'outside';
    return first <= a && b <= last ? 'inside' : 'partly';
  });
}
`,
    },
    {
      name: 'Asks it the wrong way round',
      js: `
function judgeBlocks(first, last, blocks) {
  return blocks.map(([a, b]) => {
    if (b < first || last < a) return 'outside';
    return a <= first && last <= b ? 'inside' : 'partly';
  });
}
`,
    },
    {
      name: 'Wants room on both sides',
      js: `
function judgeBlocks(first, last, blocks) {
  return blocks.map(([a, b]) => {
    if (b < first || last < a) return 'outside';
    return first < a && b < last ? 'inside' : 'partly';
  });
}
`,
    },
    {
      name: 'Forgets that both ends count',
      js: `
function judgeBlocks(first, last, blocks) {
  return blocks.map(([a, b]) => {
    const common = Math.min(b, last) - Math.max(a, first);
    if (common <= 0) return 'outside';
    return common === b - a ? 'inside' : 'partly';
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Asking only for the ends of the block', text: 'A long block can have both ends outside and the whole question in its middle. The root of a segment tree is the usual example, and with this mistake it answers that nothing was found.', wrong: 'Looks only at the ends of the block', shows: { first: 2, last: 3, blocks: [[0, 5]] } },
    { title: 'Writing ≤ in the test for outside', text: 'Both ends belong to the range. A block that ends on the first asked day shares that day. With `<=` it disappears, and the sum is short by one day.', wrong: 'Takes a common end for outside', shows: { first: 5, last: 9, blocks: [[3, 5]] } },
    { title: 'Turning inside round', text: 'The block has to lie in the question, not the question in the block. The other way round the tree would take the total of all days for an answer about a few.', wrong: 'Asks it the wrong way round', shows: { first: 1, last: 2, blocks: [[0, 7]] } },
    { title: 'Losing the + 1', text: 'From day 4 to day 9 there are six days, not five: 9 − 4 + 1. Without the 1 a single day has the length 0 and counts as nothing.', wrong: 'Forgets that both ends count', shows: { first: 0, last: 6, blocks: [[4, 4]] } },
  ],
  questions: [
    { q: 'What does a segment tree do in each of the three cases?', a: 'Outside: it hands back a value that changes nothing, such as 0 for a sum. Inside: it hands back the stored value of the node. Partly: it asks both children the same question and joins their answers.' },
    { q: 'Why is “partly” not expensive?', a: 'On each level only the blocks at the two ends of the question can be cut by it. All between them are inside, and a larger block above has answered for them already. So at most two nodes per level have to ask their children.' },
    { q: 'What changes when the end of a range is not included?', a: 'If a range goes from a up to, but not including, b, then two ranges that touch share nothing. The test for outside becomes b ≤ first or last ≤ a, now with the equals sign, and the length is b − a without a + 1. Choose one way of writing and keep to it.' },
  ],
  related: ['parts-of-a-segment-tree-for-a-range', 'which-nodes-know-this-place', 'do-two-rectangles-overlap'],
}
