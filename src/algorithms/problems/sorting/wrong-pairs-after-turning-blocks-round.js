const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const pairs = (n) => `${n} ${n === 1 ? 'pair' : 'pairs'}`
const blocks = (k) => (k ? `blocks of ${2 ** k}` : 'blocks of a single wagon')
const turned = (train, k) => train.map((_, i) => train[i ^ (2 ** k - 1)])
const wrongIn = (train) => train.reduce((sum, w, i) => sum + train.slice(i + 1).filter((v) => v < w).length, 0)
const halvesOf = (train) => range(0, Math.log2(train.length)).map((f) => 2 ** f)
/** Pairs with one wagon in each half of a block: [the larger number in front, the smaller one in front] */
const between = (train, half) => range(0, train.length).filter((i) => !(i & half)).reduce(([falls, rises], i) => {
  const right = range(0, half).map((j) => train[(i & -half) + half + j])
  return [falls + right.filter((w) => w < train[i]).length, rises + right.filter((w) => w > train[i]).length]
}, [0, 0])
const TRAIN = { type: 'row', label: 'the train', index: false }
const TURNS = { type: 'row', label: 'turns', index: false }
/** Every second block in another colour, so that the eye sees where they end. */
const striped = (train, k) => ({ now: range(0, train.length).filter((i) => !((i >> k) & 1)), pair: range(0, train.length).filter((i) => (i >> k) & 1) })
const steps = (turns, i) => ({ cells: turns, tone: { now: i < turns.length ? [i] : [], gone: range(0, Math.min(i, turns.length)) } })

export default {
  rank: 7004,
  title: 'Wrong pairs after turning blocks round',
  known: ['inversions of a list'],
  also: ['inversions after reversing blocks', 'reverse blocks of 2^k and count inversions', 'merge sort tree with swapped halves'],
  level: 'hard',
  sections: ['range-queries'],
  parts: { sorting: 'inversions' },
  tags: ['divide and conquer', 'sorting', 'counting'],
  topics: ['divide-conquer', 'sorting'],
  about: 'A turntable turns round every block of 1, 2, 4 or more wagons of a train. How many pairs stand in the wrong order after each step?',

  task: [
    'The wagons of a train carry numbers, and how many wagons there are is a power of two. In the yard there is a turntable. Each `k` in `turns` is one step: the train is cut into blocks of 2^k neighbouring wagons, and every block is turned round where it stands, so that its last wagon becomes its first. The next step goes on with the train as it is then.',
    'Two wagons are a **wrong pair** if the one with the larger number stands anywhere in front of the one with the smaller number. Wagons with equal numbers are never wrong.',
    'Return how many wrong pairs there are after each step.',
  ],
  call: {
    name: 'wrongPairsAfterTurns',
    takes: {
      wagons: { type: 'int[]', label: 'Numbers of the wagons', min: 1, max: 1000000000, least: 1, upTo: 131072, most: 8 },
      turns: { type: 'int[]', label: 'Steps: blocks of 2^k wagons', min: 0, max: 17, least: 1, upTo: 100000, most: 5 },
    },
    gives: 'long[]',
    valid({ wagons, turns }) {
      if (wagons.length & (wagons.length - 1)) return 'The number of wagons has to be a power of two: 1, 2, 4, 8 and so on.'
      if (turns.some((k) => 2 ** k > wagons.length)) return 'No block can be longer than the train, so 2^k is at most the number of wagons.'
    },
  },
  examples: [
    { in: { wagons: [6, 2, 7, 7, 3, 9, 4, 1], turns: [1, 3, 2] }, out: [14, 13, 10], why: 'Blocks of 2 are turned first, and the train is 2 6 7 7 9 3 1 4. Then the whole train makes it 4 1 3 9 7 7 6 2, and blocks of 4 make it 9 3 1 4 2 6 7 7.' },
    { in: { wagons: [5, 8, 5, 2], turns: [2, 2, 0] }, out: [1, 4, 4], why: 'Turned round once the train is 2 5 8 5, and only 8 before 5 is wrong. Turned again it is as before. A block of one wagon looks the same from both sides.' },
  ],
  limits: [
    { is: '1 to 131,072 wagons, always a power of two', so: 'So the two halves of a block are blocks as well, down to a single wagon.' },
    { is: '1 to 100,000 steps', so: 'Even one walk along the train for each step is too much: 13 billion wagons.' },
    { is: 'No block is longer than the train', so: 'So `k` is 17 at most. A little work for each size of block is no problem.', met: ({ wagons, turns }) => turns.some((k) => k === 17 && 2 ** k === wagons.length) },
    { is: 'Each number between 1 and 1,000,000,000', so: 'Only the order of the numbers counts, and some may be equal.' },
    { is: 'The answers can be too large for an `int`', so: 'A train of 131,072 wagons that stands backwards has 8,589,869,056 wrong pairs. Count with `long` in Java and C++.', met: ({ wagons }) => wagons.length === 131072 },
  ],
  hints: [
    'Turn the whole train round. What happens to two wagons that stand in different halves of it? And which step can change the order of two wagons side by side?',
    'For every two wagons there is a smallest block that holds both. Count the wrong pairs for each size of block on its own. Merge sort passes through these sizes one after the other.',
    'A step changes sides for all pairs of some sizes and leaves the other sizes alone. Which sizes are these? And what else do you have to count, so that you know how many are wrong afterwards?',
  ],
  asks: {
    views: { train: TRAIN, turns: TURNS },
    *steps({ wagons, turns }) {
      const states = turns.reduce((all, k) => [...all, turned(all.at(-1), k)], [wagons])
      const draw = (i, say, tone = {}, on = i) => ({ say, train: { cells: states[i], tone }, turns: steps(turns, on) })
      yield draw(0, `A train with ${wagons.length} wagons. 6 stands before 2: the larger number is in front, so this pair is wrong.`, { bad: [0, 1] })
      yield draw(0, 'The two 7 are equal. They are never a wrong pair, whatever is turned.', { kept: [2, 3] })
      yield draw(0, `The first step has k = ${turns[0]}. The train is cut into ${blocks(turns[0])}.`, striped(wagons, turns[0]))
      yield draw(1, `Each block was turned round where it stands. Now ${wrongIn(states[1])} pairs are wrong.`, striped(wagons, turns[0]), 0)
      yield draw(2, `k = ${turns[1]} makes one block of all ${wagons.length}. It is turned as the train is now, and ${wrongIn(states[2])} pairs are wrong.`, striped(wagons, turns[1]), 1)
      yield draw(3, `The last step turns ${blocks(turns[2])}, and ${wrongIn(states[3])} are left. So the answer is ${states.slice(1).map(wrongIn).join(', ')}.`, striped(wagons, turns[2]), 2)
    },
  },
  hidden: [
    { name: 'One wagon', in: { wagons: [4], turns: [0, 0] }, breaks: 'Cutting a train into halves that has none. There is no pair here, and nothing ever changes.' },
    { name: 'Blocks of one', in: { wagons: [3, 8, 1, 6], turns: [0, 0] }, breaks: 'Exchanging one size too many. Turning a single wagon changes nothing, and 3 pairs stay wrong.', catches: ['Exchanges one size of block too many'] },
    { name: 'All numbers equal', in: { wagons: [7, 7, 7, 7], turns: [1, 2] }, breaks: 'Taking every pair that is not wrong for one that gets wrong by turning. Equal numbers stay right on both sides.', catches: ['Takes equal numbers for a right pair'] },
    { name: 'Turned twice', in: { wagons: [2, 9, 5, 7], turns: [2, 2, 2] }, breaks: 'Beginning each step with the train as it came. After the second step it stands as at first, with 2 wrong pairs.', catches: ['Begins each step with the first train'] },
    { name: 'The whole train once', in: { wagons: [1, 2, 3, 4], turns: [2] }, breaks: 'Exchanging only the two halves. The wagons inside each half are turned round as well, so all 6 pairs get wrong.', catches: ['Exchanges only one size of block'] },
    { name: 'Small blocks after large ones', in: { wagons: [10, 30, 20, 20, 50, 40, 70, 60], turns: [3, 1, 2] }, breaks: 'Any mix-up of the sizes. The three steps exchange 3 sizes, then 1, then 2 of them, and the 20 stands there twice.', catches: ['Exchanges only one size of block', 'Takes equal numbers for a right pair', 'Begins each step with the first train', 'Exchanges one size of block too many'] },
    { name: 'Smallest and largest numbers', in: { wagons: [1000000000, 1], turns: [1, 0, 1] }, breaks: 'Counting the one pair of a train with two wagons wrongly. It is right after the first step and wrong after the last.', catches: ['Begins each step with the first train'] },
    { name: 'Two hundred wagons and more', size: 256, make: 'random', breaks: 'Any slip in a longer row of steps. Every size of block is turned many times here.', catches: ['Takes equal numbers for a right pair', 'Exchanges only one size of block', 'Begins each step with the first train'] },
    { name: 'Largest size, by chance', size: 131072, make: 'random', breaks: 'Sorting the train anew for each step. That is 100,000 times 17 rounds of merging.', catches: ['every-pair', 'merge-again', 'Counts in 32 bits'] },
    { name: 'Largest size, backwards', size: 131072, make: (r, n) => { const most = Math.floor(Math.log2(n)), size = 2 ** most; return { wagons: r.list(size, (i) => 7 * (size - i) + r.int(0, 6)), turns: r.list(Math.min(n, 100000), () => r.int(0, most)) } }, want: ({ wagons: { length: n }, turns }) => { let mask = 0; return turns.map((k) => (n / 2) * ((n - 1) ^ (mask ^= 2 ** k - 1))) }, breaks: 'Keeping the number of wrong pairs in 32 bits. At first all 8,589,869,056 pairs are wrong.', catches: ['every-pair', 'merge-again', 'Counts in 32 bits'] },
    { name: 'Largest size, always the whole train', size: 131072, make: (r, n) => { const most = Math.floor(Math.log2(n)); return { wagons: r.ints(2 ** most, 1, 1000), turns: Array(Math.min(n, 100000)).fill(most) } }, breaks: 'Moving wagons. Each step turns round all 131,072 of them, and there are many equal numbers.', catches: ['every-pair', 'merge-again', 'Counts in 32 bits', 'Takes equal numbers for a right pair'] },
    { name: 'Largest size, in order', size: 131072, make: 'worst', breaks: 'Counting for each step which pairs got wrong. Turning the whole train spoils all of them at once.', catches: ['every-pair', 'merge-again', 'Counts in 32 bits'] },
  ],
  random(r, n = r.int(1, 8)) {
    const most = Math.floor(Math.log2(n)), high = n > 1000 ? 1000000000 : n > 8 ? 40 : r.pick([3, 6, 30])
    return { wagons: r.ints(2 ** most, 1, high), turns: r.list(n > 8 ? Math.min(n, 100000) : r.int(1, 4), () => r.int(0, most)) }
  },
  worst(n) {
    const most = Math.floor(Math.log2(n))
    return { wagons: range(1, 2 ** most + 1), turns: range(0, Math.min(n, 100000)).map((i) => most - (i % 2)) }
  },

  approaches: [
    {
      id: 'every-pair',
      name: 'Turn the blocks and compare every pair',
      time: 'O(q · n²)', space: 'O(n)', growth: false,
      cost: 'For q steps and n wagons. Each step compares n · (n − 1) / 2 pairs. With 131,072 wagons that is 8.6 billion for a single step, and there can be 100,000 steps.',
      idea: [
        'Do what the task says. Go through the train block by block and swap the first wagon of a block with its last one, the second with the last but one, and so on to its middle.',
        'Then take each wagon in turn and count the wagons behind it that have a smaller number.',
      ],
      right: 'The train is really turned, so it stands as it should after each step. Every two wagons are compared once, when the one in front is held, and the pair is counted exactly when the front number is larger.',
      use: 'For a handful of wagons, and to have answers a quicker way can be checked against.',
      views: { train: TRAIN, turns: TURNS },
      *steps({ wagons, turns }) {
        let train = wagons
        const answer = []
        yield { at: 'begin', say: `A copy of the train, ${wagons.length === 1 ? 'a single wagon' : `${wagons.length} wagons`}. There are ${pairs((wagons.length * (wagons.length - 1)) / 2)} to compare after each step.`, vars: { answer: '[]' }, train: { cells: train }, turns: steps(turns, 0) }
        for (const [i, k] of turns.entries()) {
          yield { at: 'size', say: `k = ${k}: cut the train into ${blocks(k)}.`, vars: { answer: `[${answer.join(', ')}]`, size: 2 ** k }, train: { cells: train, tone: striped(train, k) }, turns: steps(turns, i) }
          train = turned(train, k)
          const wrong = wrongIn(train)
          answer.push(wrong)
          yield { at: [...(k ? ['turn'] : []), ...(train.length > 1 ? ['compare'] : []), 'save'], say: `${k ? 'Each block is turned round.' : 'Nothing moves.'} Comparing all pairs again finds ${wrong} wrong.`, vars: { answer: `[${answer.join(', ')}]`, size: 2 ** k, wrong }, train: { cells: train, tone: striped(train, k) }, turns: steps(turns, i) }
        }
        yield { at: 'end', say: `All steps are done: ${answer.join(', ')}.`, vars: { answer: `[${answer.join(', ')}]` }, train: { cells: train }, turns: steps(turns, turns.length) }
        return answer
      },
      code: {
        python: `
def wrong_pairs_after_turns(wagons, turns):
    train, answer = list(wagons), []             #@ begin
    n = len(train)
    for k in turns:
        size = 2 ** k                            #@ size
        for start in range(0, n, size):
            i, j = start, start + size - 1
            while i < j:
                train[i], train[j] = train[j], train[i]   #@ turn
                i += 1
                j -= 1
        wrong = 0
        for i in range(n):
            for j in range(i + 1, n):
                if train[i] > train[j]:          #@ compare
                    wrong += 1
        answer.append(wrong)                     #@ save
    return answer                                #@ end
`,
        js: `
function wrongPairsAfterTurns(wagons, turns) {
  const train = [...wagons], answer = [];        //@ begin
  const n = train.length;
  for (const k of turns) {
    const size = 2 ** k;                         //@ size
    for (let start = 0; start < n; start += size) {
      for (let i = start, j = start + size - 1; i < j; i++, j--) {
        [train[i], train[j]] = [train[j], train[i]];   //@ turn
      }
    }
    let wrong = 0;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        if (train[i] > train[j]) wrong++;        //@ compare
      }
    }
    answer.push(wrong);                          //@ save
  }
  return answer;                                 //@ end
}
`,
        java: `
class Solution {
  static long[] wrongPairsAfterTurns(int[] wagons, int[] turns) {
    int[] train = wagons.clone();                //@ begin
    long[] answer = new long[turns.length];      //@ begin
    int n = train.length;
    for (int t = 0; t < turns.length; t++) {
      int size = 1 << turns[t];                  //@ size
      for (int start = 0; start < n; start += size) {
        for (int i = start, j = start + size - 1; i < j; i++, j--) {
          int wagon = train[i];                  //@ turn
          train[i] = train[j];                   //@ turn
          train[j] = wagon;                      //@ turn
        }
      }
      long wrong = 0;
      for (int i = 0; i < n; i++) {
        for (int j = i + 1; j < n; j++) {
          if (train[i] > train[j]) wrong++;      //@ compare
        }
      }
      answer[t] = wrong;                         //@ save
    }
    return answer;                               //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<long long> wrongPairsAfterTurns(const vector<int>& wagons,
                                       const vector<int>& turns) {
  vector<int> train = wagons;                    //@ begin
  vector<long long> answer;                      //@ begin
  int n = train.size();
  for (int k : turns) {
    int size = 1 << k;                           //@ size
    for (int start = 0; start < n; start += size) {
      for (int i = start, j = start + size - 1; i < j; i++, j--) {
        swap(train[i], train[j]);                //@ turn
      }
    }
    long long wrong = 0;
    for (int i = 0; i < n; i++) {
      for (int j = i + 1; j < n; j++) {
        if (train[i] > train[j]) wrong++;        //@ compare
      }
    }
    answer.push_back(wrong);                     //@ save
  }
  return answer;                                 //@ end
}
`,
      },
    },
    {
      id: 'merge-again',
      name: 'Turn the blocks and count with merge sort',
      time: 'O(q · n log n)', space: 'O(n)', growth: false,
      cost: 'For q steps and n wagons. A train of 131,072 wagons needs 17 rounds of merging, 2.2 million wagons in all. 100,000 steps make more than 220 billion of them.',
      idea: [
        'Merge sort counts many wrong pairs at once. Take a block whose two halves are sorted already. For a wagon of the right half, find the first wagon of the left half with a larger number: this one and all behind it are wrong with it.',
        'Then the block is sorted, and two such blocks make the halves of the next larger one. Sorting a half does not harm the count, because all its wagons stay on their side.',
        'In the table each size of block has a row of its own. Look along a row: how many different numbers stand in it?',
      ],
      right: 'Any two wagons stand in different halves of exactly one block, the smallest one that holds both. There they are compared, and until then sorting has only moved them inside their own halves. So each wrong pair is counted once, in the row of this size.',
      use: 'When the steps turn stretches of any place and length. Then nothing is left from the count before, and with few steps counting anew is enough.',
      views: { train: TRAIN, turns: TURNS, counts: { type: 'grid', label: 'wrong pairs between two halves, step by step' } },
      *steps({ wagons, turns }) {
        let train = wagons
        const answer = [], halves = halvesOf(wagons), table = halves.map(() => turns.map(() => ''))
        const draw = (tone = {}) => ({ rows: halves.length ? table.map((r) => [...r]) : [['–']], left: halves.length ? halves.map((h) => `halves of ${h}`) : ['no halves'], top: halves.length ? turns.map((_, i) => `step ${i + 1}`) : [''], tone })
        yield { at: 'begin', say: 'The table gets a row for each size of block and a column for each step.', vars: { answer: '[]' }, train: { cells: train }, turns: steps(turns, 0), counts: draw() }
        for (const [i, k] of turns.entries()) {
          train = turned(train, k)
          let wrong = 0
          yield { at: k ? ['size', 'turn'] : 'size', say: k ? `k = ${k}: the ${blocks(k)} are turned round.` : 'k = 0: turning single wagons changes nothing.', vars: { answer: `[${answer.join(', ')}]` }, train: { cells: train, tone: striped(train, k) }, turns: steps(turns, i), counts: draw() }
          for (const [f, half] of halves.entries()) {
            const [falls] = between(train, half)
            wrong += falls
            table[f][i] = falls
            yield { at: ['halves', 'pass', 'add', 'sort'], say: `Halves of ${half}: ${falls ? `${pairs(falls)} with the larger number in the left half` : 'no larger number in a left half'}.`, vars: { answer: `[${answer.join(', ')}]`, half, wrong }, train: { cells: train, tone: striped(train, f) }, turns: steps(turns, i), counts: draw({ now: [[f, i]] }) }
          }
          answer.push(wrong)
          yield { at: 'save', say: halves.length ? `The column adds up to ${wrong}. That is the answer of step ${i + 1}.` : 'A single wagon has no pair.', vars: { answer: `[${answer.join(', ')}]`, wrong }, train: { cells: train }, turns: steps(turns, i), counts: draw({ good: halves.map((_, f) => [f, i]) }) }
        }
        yield { at: 'end', say: halves.length ? `All steps are done: ${answer.join(', ')}. No row of the table holds more than two different numbers.` : 'All steps are done, and no pair was ever there.', vars: { answer: `[${answer.join(', ')}]` }, train: { cells: train }, turns: steps(turns, turns.length), counts: draw() }
        return answer
      },
      code: {
        python: `
def count_wrong(train):
    line, n = list(train), len(train)
    wrong, half = 0, 1
    while half < n:
        for start in range(0, n, 2 * half):
            left = line[start:start + half]      #@ halves
            right = line[start + half:start + 2 * half]   #@ halves
            a = 0
            for wagon in right:
                while a < half and left[a] <= wagon:   #@ pass
                    a += 1
                wrong += half - a                #@ add
            line[start:start + 2 * half] = sorted(left + right)   #@ sort
        half *= 2
    return wrong

def wrong_pairs_after_turns(wagons, turns):
    train, answer = list(wagons), []             #@ begin
    for k in turns:
        size = 2 ** k                            #@ size
        if k > 0:
            for start in range(0, len(train), size):
                block = train[start:start + size]   #@ turn
                train[start:start + size] = block[::-1]   #@ turn
        answer.append(count_wrong(train))        #@ save
    return answer                                #@ end
`,
        js: `
function countWrong(train) {
  const line = Int32Array.from(train), n = train.length;
  let wrong = 0;
  for (let half = 1; half < n; half *= 2) {
    for (let start = 0; start < n; start += 2 * half) {
      const left = line.slice(start, start + half);   //@ halves
      let a = 0;
      for (let b = start + half; b < start + 2 * half; b++) {
        while (a < half && left[a] <= line[b]) a++;   //@ pass
        wrong += half - a;                       //@ add
      }
      line.subarray(start, start + 2 * half).sort();   //@ sort
    }
  }
  return wrong;
}

function wrongPairsAfterTurns(wagons, turns) {
  const train = Int32Array.from(wagons), answer = [];   //@ begin
  for (const k of turns) {
    const size = 2 ** k;                         //@ size
    for (let start = 0; k > 0 && start < train.length; start += size) {
      train.subarray(start, start + size).reverse();   //@ turn
    }
    answer.push(countWrong(train));              //@ save
  }
  return answer;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  private static long countWrong(int[] train) {
    int[] line = train.clone();
    int n = line.length;
    long wrong = 0;
    for (int half = 1; half < n; half *= 2) {
      for (int start = 0; start < n; start += 2 * half) {
        int middle = start + half, a = start;    //@ halves
        for (int b = middle; b < middle + half; b++) {
          while (a < middle && line[a] <= line[b]) a++;   //@ pass
          wrong += middle - a;                   //@ add
        }
        Arrays.sort(line, start, start + 2 * half);   //@ sort
      }
    }
    return wrong;
  }

  static long[] wrongPairsAfterTurns(int[] wagons, int[] turns) {
    int[] train = wagons.clone();                //@ begin
    long[] answer = new long[turns.length];      //@ begin
    for (int t = 0; t < turns.length; t++) {
      int size = 1 << turns[t];                  //@ size
      for (int start = 0; size > 1 && start < train.length; start += size) {
        for (int i = start, j = start + size - 1; i < j; i++, j--) {
          int wagon = train[i];                  //@ turn
          train[i] = train[j];                   //@ turn
          train[j] = wagon;                      //@ turn
        }
      }
      answer[t] = countWrong(train);             //@ save
    }
    return answer;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long countWrong(vector<int> line) {
  int n = line.size();
  long long wrong = 0;
  for (int half = 1; half < n; half *= 2) {
    for (int start = 0; start < n; start += 2 * half) {
      int middle = start + half, a = start;      //@ halves
      for (int b = middle; b < middle + half; b++) {
        while (a < middle && line[a] <= line[b]) a++;   //@ pass
        wrong += middle - a;                     //@ add
      }
      auto from = line.begin() + start;          //@ sort
      inplace_merge(from, from + half, from + 2 * half);   //@ sort
    }
  }
  return wrong;
}

vector<long long> wrongPairsAfterTurns(const vector<int>& wagons,
                                       const vector<int>& turns) {
  vector<int> train = wagons;                    //@ begin
  vector<long long> answer;                      //@ begin
  for (int k : turns) {
    int size = 1 << k;                           //@ size
    for (int start = 0; size > 1 && start < (int)train.size(); start += size) {
      reverse(train.begin() + start, train.begin() + start + size);   //@ turn
    }
    answer.push_back(countWrong(train));         //@ save
  }
  return answer;                                 //@ end
}
`,
      },
    },
    {
      id: 'two-counts-for-each-size',
      name: 'Two counts for each size, and exchange them',
      time: 'O(n log n + q · log n)', space: 'O(n + q)', growth: false,
      cost: 'For n wagons and q steps. One merge sort at the beginning, 2.2 million wagons for the largest train. Then each step exchanges at most 17 pairs of numbers, 1.7 million in all.',
      idea: [
        'Look at a block that is turned round. Its two halves change places, and each half is turned round too. So the same happens in the halves, in their halves, and so on down to blocks of 2.',
        'Two wagons in different halves of one of these blocks change their order. A wrong pair becomes a right one, and a right one becomes wrong.',
        'So count once, while merging: for each size of block the pairs that **fall** from the left half to the right one, and the pairs that **rise**. A step with `k` exchanges these two counts for the first k sizes. No wagon has to move any more.',
      ],
      right: 'Take any two wagons and the smallest block that holds both, so that they stand in different halves of it. If the turned blocks are at least as long, the order of the two is reversed, and afterwards they stand in different halves of a block of the same size again. If the turned blocks are shorter, each of the two stays in its own half, and their order stays. So every step exchanges falling and rising for all pairs of the sizes up to its own and touches no pair of a larger one. Equal pairs are in neither count.',
      use: 'Whenever a step does the same to all blocks of one size. Counts for each level of a merge sort can also be kept when only some halves change places, in a tree with a switch in each node.',
      views: { train: TRAIN, turns: TURNS, counts: { type: 'grid', label: 'pairs between the two halves of a block' } },
      *steps({ wagons, turns }) {
        const halves = halvesOf(wagons), falls = halves.map(() => ''), rises = halves.map(() => ''), answer = []
        let train = wagons, wrong = 0
        const draw = (tone = {}) => ({ rows: halves.length ? halves.map((_, f) => [falls[f], rises[f]]) : [['–', '–']], left: halves.length ? halves.map((h) => `halves of ${h}`) : ['no halves'], top: ['fall', 'rise'], tone })
        yield { at: 'begin', say: 'For each size of block, count the pairs that fall from the left half to the right one, and those that rise.', vars: {}, train: { cells: train }, turns: { cells: turns }, counts: draw() }
        for (const [f, half] of halves.entries()) {
          ;[falls[f], rises[f]] = between(wagons, half)
          const equal = half * wagons.length / 2 - falls[f] - rises[f]
          yield { at: ['halves', 'below', 'above', 'sort', 'keep'], say: `Halves of ${half}: ${falls[f]} fall, ${rises[f]} rise${equal ? `, and ${pairs(equal)} of equal numbers ${equal === 1 ? 'counts' : 'count'} nowhere` : ''}.`, vars: { half }, train: { cells: train, tone: striped(train, f) }, turns: { cells: turns }, counts: draw({ now: [[f, 0], [f, 1]] }) }
        }
        wrong = falls.reduce((sum, x) => sum + x, 0)
        yield { at: 'sum', say: `The pairs that fall are the wrong ones, ${wrong} in all. From now on the wagons are not needed any more.`, vars: { wrong }, train: { cells: train }, turns: steps(turns, 0), counts: draw({ bad: halves.map((_, f) => [f, 0]) }) }
        for (const [i, k] of turns.entries()) {
          const was = wrong, rows = range(0, k)
          for (const f of rows) { wrong += rises[f] - falls[f]; [falls[f], rises[f]] = [rises[f], falls[f]] }
          train = turned(train, k)
          answer.push(wrong)
          yield { at: [...(k ? ['change', 'swap'] : []), 'save'], say: k ? `k = ${k}: in the first ${k === 1 ? 'row' : `${k} rows`} falling and rising change places. ${was} wrong pairs become ${wrong}.` : `k = 0: blocks of one wagon have no halves. Still ${pairs(wrong)}.`, vars: { wrong, answer: `[${answer.join(', ')}]` }, train: { cells: train, tone: striped(train, k) }, turns: steps(turns, i), counts: draw({ now: rows.map((f) => [f, 0]), pair: rows.map((f) => [f, 1]) }) }
        }
        yield { at: 'end', say: `All steps are done: ${answer.join(', ')}. The train above was only drawn for you.`, vars: { wrong, answer: `[${answer.join(', ')}]` }, train: { cells: train }, turns: steps(turns, turns.length), counts: draw() }
        return answer
      },
      code: {
        python: `
def wrong_pairs_after_turns(wagons, turns):
    falls, rises = [], []                        #@ begin
    line, n, half = list(wagons), len(wagons), 1
    while half < n:
        fall = rise = 0
        for start in range(0, n, 2 * half):
            left = line[start:start + half]      #@ halves
            right = line[start + half:start + 2 * half]   #@ halves
            a = b = 0
            for wagon in right:
                while a < half and left[a] < wagon:   #@ below
                    a += 1
                while b < half and left[b] <= wagon:   #@ above
                    b += 1
                rise += a                        #@ below
                fall += half - b                 #@ above
            line[start:start + 2 * half] = sorted(left + right)   #@ sort
        falls.append(fall)                       #@ keep
        rises.append(rise)                       #@ keep
        half *= 2
    wrong, answer = sum(falls), []               #@ sum
    for k in turns:
        for f in range(k):
            wrong += rises[f] - falls[f]         #@ change
            falls[f], rises[f] = rises[f], falls[f]   #@ swap
        answer.append(wrong)                     #@ save
    return answer                                #@ end
`,
        js: `
function wrongPairsAfterTurns(wagons, turns) {
  const falls = [], rises = [], answer = [];     //@ begin
  const line = Int32Array.from(wagons), n = line.length;
  for (let half = 1; half < n; half *= 2) {
    let fall = 0, rise = 0;
    for (let start = 0; start < n; start += 2 * half) {
      const middle = start + half;               //@ halves
      let a = start, b = start;                  //@ halves
      for (let i = middle; i < middle + half; i++) {
        while (a < middle && line[a] < line[i]) a++;    //@ below
        while (b < middle && line[b] <= line[i]) b++;   //@ above
        rise += a - start;                       //@ below
        fall += middle - b;                      //@ above
      }
      line.subarray(start, start + 2 * half).sort();   //@ sort
    }
    falls.push(fall);                            //@ keep
    rises.push(rise);                            //@ keep
  }
  let wrong = falls.reduce((sum, x) => sum + x, 0);   //@ sum
  for (const k of turns) {
    for (let f = 0; f < k; f++) {
      wrong += rises[f] - falls[f];              //@ change
      [falls[f], rises[f]] = [rises[f], falls[f]];   //@ swap
    }
    answer.push(wrong);                          //@ save
  }
  return answer;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long[] wrongPairsAfterTurns(int[] wagons, int[] turns) {
    long[] falls = new long[18], rises = new long[18];   //@ begin
    int[] line = wagons.clone();
    int n = line.length, size = 0;
    long wrong = 0;
    for (int half = 1; half < n; half *= 2, size++) {
      long fall = 0, rise = 0;
      for (int start = 0; start < n; start += 2 * half) {
        int middle = start + half, a = start, b = start;   //@ halves
        for (int i = middle; i < middle + half; i++) {
          while (a < middle && line[a] < line[i]) a++;    //@ below
          while (b < middle && line[b] <= line[i]) b++;   //@ above
          rise += a - start;                     //@ below
          fall += middle - b;                    //@ above
        }
        Arrays.sort(line, start, start + 2 * half);   //@ sort
      }
      falls[size] = fall;                        //@ keep
      rises[size] = rise;                        //@ keep
    }
    for (long fall : falls) wrong += fall;       //@ sum
    long[] answer = new long[turns.length];
    for (int t = 0; t < turns.length; t++) {
      for (int f = 0; f < turns[t]; f++) {
        wrong += rises[f] - falls[f];            //@ change
        long fall = falls[f];                    //@ swap
        falls[f] = rises[f];                     //@ swap
        rises[f] = fall;                         //@ swap
      }
      answer[t] = wrong;                         //@ save
    }
    return answer;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

vector<long long> wrongPairsAfterTurns(const vector<int>& wagons,
                                       const vector<int>& turns) {
  vector<long long> falls, rises, answer;        //@ begin
  vector<int> line = wagons;
  int n = line.size();
  for (int half = 1; half < n; half *= 2) {
    long long fall = 0, rise = 0;
    for (int start = 0; start < n; start += 2 * half) {
      int middle = start + half, a = start, b = start;   //@ halves
      for (int i = middle; i < middle + half; i++) {
        while (a < middle && line[a] < line[i]) a++;    //@ below
        while (b < middle && line[b] <= line[i]) b++;   //@ above
        rise += a - start;                       //@ below
        fall += middle - b;                      //@ above
      }
      auto from = line.begin() + start;          //@ sort
      inplace_merge(from, from + half, from + 2 * half);   //@ sort
    }
    falls.push_back(fall);                       //@ keep
    rises.push_back(rise);                       //@ keep
  }
  long long wrong = 0;
  for (long long fall : falls) wrong += fall;    //@ sum
  for (int k : turns) {
    for (int f = 0; f < k; f++) {
      wrong += rises[f] - falls[f];              //@ change
      swap(falls[f], rises[f]);                  //@ swap
    }
    answer.push_back(wrong);                     //@ save
  }
  return answer;                                 //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Exchanges only one size of block',
      js: `
function wrongPairsAfterTurns(wagons, turns) {
  const n = wagons.length, line = [...wagons], falls = [], rises = [];
  for (let half = 1; half < n; half *= 2) {
    let fall = 0, rise = 0;
    for (let s = 0; s < n; s += 2 * half) {
      let a = s, b = s;
      for (let i = s + half; i < s + 2 * half; i++) {
        while (a < s + half && line[a] < line[i]) a++;
        while (b < s + half && line[b] <= line[i]) b++;
        rise += a - s; fall += s + half - b;
      }
      const block = line.slice(s, s + 2 * half).sort((x, y) => x - y);
      for (let i = 0; i < block.length; i++) line[s + i] = block[i];
    }
    falls.push(fall); rises.push(rise);
  }
  let wrong = falls.reduce((sum, x) => sum + x, 0);
  return turns.map((k) => {
    if (k > 0) { const f = k - 1; wrong += rises[f] - falls[f]; [falls[f], rises[f]] = [rises[f], falls[f]]; }
    return wrong;
  });
}
`,
    },
    {
      name: 'Takes equal numbers for a right pair',
      js: `
function wrongPairsAfterTurns(wagons, turns) {
  const n = wagons.length, line = [...wagons], falls = [], rises = [];
  for (let half = 1; half < n; half *= 2) {
    let fall = 0;
    for (let s = 0; s < n; s += 2 * half) {
      let b = s;
      for (let i = s + half; i < s + 2 * half; i++) {
        while (b < s + half && line[b] <= line[i]) b++;
        fall += s + half - b;
      }
      const block = line.slice(s, s + 2 * half).sort((x, y) => x - y);
      for (let i = 0; i < block.length; i++) line[s + i] = block[i];
    }
    falls.push(fall); rises.push((n / 2) * half - fall);
  }
  let wrong = falls.reduce((sum, x) => sum + x, 0);
  return turns.map((k) => {
    for (let f = 0; f < k; f++) { wrong += rises[f] - falls[f]; [falls[f], rises[f]] = [rises[f], falls[f]]; }
    return wrong;
  });
}
`,
    },
    {
      name: 'Exchanges one size of block too many',
      js: `
function wrongPairsAfterTurns(wagons, turns) {
  const n = wagons.length, line = [...wagons], falls = [], rises = [];
  for (let half = 1; half < n; half *= 2) {
    let fall = 0, rise = 0;
    for (let s = 0; s < n; s += 2 * half) {
      let a = s, b = s;
      for (let i = s + half; i < s + 2 * half; i++) {
        while (a < s + half && line[a] < line[i]) a++;
        while (b < s + half && line[b] <= line[i]) b++;
        rise += a - s; fall += s + half - b;
      }
      const block = line.slice(s, s + 2 * half).sort((x, y) => x - y);
      for (let i = 0; i < block.length; i++) line[s + i] = block[i];
    }
    falls.push(fall); rises.push(rise);
  }
  let wrong = falls.reduce((sum, x) => sum + x, 0);
  return turns.map((k) => {
    for (let f = 0; f <= k && f < falls.length; f++) { wrong += rises[f] - falls[f]; [falls[f], rises[f]] = [rises[f], falls[f]]; }
    return wrong;
  });
}
`,
    },
    {
      name: 'Begins each step with the first train',
      js: `
function wrongPairsAfterTurns(wagons, turns) {
  const n = wagons.length, line = [...wagons], falls = [], rises = [];
  for (let half = 1; half < n; half *= 2) {
    let fall = 0, rise = 0;
    for (let s = 0; s < n; s += 2 * half) {
      let a = s, b = s;
      for (let i = s + half; i < s + 2 * half; i++) {
        while (a < s + half && line[a] < line[i]) a++;
        while (b < s + half && line[b] <= line[i]) b++;
        rise += a - s; fall += s + half - b;
      }
      const block = line.slice(s, s + 2 * half).sort((x, y) => x - y);
      for (let i = 0; i < block.length; i++) line[s + i] = block[i];
    }
    falls.push(fall); rises.push(rise);
  }
  return turns.map((k) => falls.reduce((sum, fall, f) => sum + (f < k ? rises[f] : fall), 0));
}
`,
    },
    {
      name: 'Counts in 32 bits',
      js: `
function wrongPairsAfterTurns(wagons, turns) {
  const n = wagons.length, line = [...wagons], falls = [], rises = [];
  for (let half = 1; half < n; half *= 2) {
    let fall = 0, rise = 0;
    for (let s = 0; s < n; s += 2 * half) {
      let a = s, b = s;
      for (let i = s + half; i < s + 2 * half; i++) {
        while (a < s + half && line[a] < line[i]) a++;
        while (b < s + half && line[b] <= line[i]) b++;
        rise += a - s; fall += s + half - b;
      }
      const block = line.slice(s, s + 2 * half).sort((x, y) => x - y);
      for (let i = 0; i < block.length; i++) line[s + i] = block[i];
    }
    falls.push(fall | 0); rises.push(rise | 0);
  }
  let wrong = falls.reduce((sum, x) => (sum + x) | 0, 0);
  return turns.map((k) => {
    for (let f = 0; f < k; f++) { wrong = (wrong + rises[f] - falls[f]) | 0; [falls[f], rises[f]] = [rises[f], falls[f]]; }
    return wrong;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Exchanging the two halves only', text: 'If a block is turned round, its halves change places, but the wagons inside each half are turned as well. So not only the counts of this size change sides, but those of all smaller sizes too.', wrong: 'Exchanges only one size of block', shows: { wagons: [3, 5, 2, 4], turns: [2] } },
    { title: 'Right is not all that is not wrong', text: 'It is tempting to keep the wrong pairs only and to take all others for the right ones. But equal numbers are in neither group: turned round, they are still not wrong. So count both groups, or keep the number of equal pairs apart.', wrong: 'Takes equal numbers for a right pair', shows: { wagons: [5, 5], turns: [1] } },
    { title: 'One size too many', text: 'Blocks of 2^k have halves of 2^(k − 1). With sizes counted from 0, as the lists are here, a step with `k` exchanges the sizes 0 to k − 1, which are k of them. For `k = 0` nothing happens.', wrong: 'Exchanges one size of block too many', shows: { wagons: [8, 3, 9, 6], turns: [0, 1] } },
    { title: 'Forgetting the steps before', text: 'The steps build on each other. Whoever takes the counts of the first train for every step gets only the first answer right. Exchange the two counts in place, so that the next step finds them as they are now.', wrong: 'Begins each step with the first train', shows: { wagons: [2, 6], turns: [1, 1] } },
  ],
  questions: [
    { q: 'How many different answers can there be?', a: 'Each size of block has its counts either as at the beginning or exchanged. With 17 sizes that makes 2^17 = 131,072 cases at most, however many steps there are. In the same way the train has only that many orders it can ever stand in.' },
    { q: 'Where does each wagon stand after all the steps?', a: 'Count places from 0. Turning blocks of 2^k takes the wagon at place i to the place i XOR (2^k − 1). So keep one number, the XOR of all these 2^k − 1, and you can tell every place without moving a wagon.' },
    { q: 'Could a Fenwick tree count the wrong pairs at the start?', a: 'It counts them for the whole train in one number, and that is not enough. You need a number for each size of block. Merge sort has them anyway, because it finishes one size before it begins the next.' },
    { q: 'Does the number of wagons have to be a power of two?', a: 'It has to for turning the whole train. With 12 wagons and blocks of 1, 2 or 4 the same idea works: pairs from different blocks of 4 never change their order, so they are counted once at the beginning and added to every answer.' },
  ],
  related: ['count-the-inversions', 'formula-tree-whose-numbers-change', 'smaller-numbers-to-the-right'],
}
