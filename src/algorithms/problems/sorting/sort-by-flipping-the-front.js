const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const flip = (train, k) => [...train.slice(0, k).reverse(), ...train.slice(k)]
const sorted = (train) => train.every((w, i) => !i || train[i - 1] < w)
const times = (n) => (n === 1 ? '1 flip' : `${n} flips`)

export default {
  rank: 713,
  title: 'Sort by flipping the front',
  known: ['pancake sort'],
  also: ['pancake sorting', 'prefix reversal', 'sort a list by reversing its first k elements'],
  level: 'medium',
  tags: ['sorting', 'simulation', 'maths'],
  topics: ['sorting', 'arrays'],
  about: 'The only move allowed is to turn round the first k elements of the list. Two such moves bring any element to its place.',

  task: [
    'On a model railway the track ends at a turntable. For a flip of k the first k wagons roll onto it, it turns half round, and they roll back. After that these k wagons stand in the opposite order. All wagons behind them stay where they are.',
    '`wagons` holds the numbers 1 to n, each of them once, the wagon at the turntable first. Return a list of flips after which the train stands in the order 1, 2, 3 up to n. Each flip is the number k of wagons that are turned. Any list of at most 2 · n flips is right, and a train that is in order needs none.',
  ],
  call: {
    name: 'flipsToSort',
    takes: { wagons: { type: 'int[]', label: 'Wagons', min: 1, max: 100, least: 1, upTo: 100, most: 6 } },
    gives: 'int[]',
    valid: ({ wagons }) => ([...wagons].sort((a, b) => a - b).every((w, i) => w === i + 1) ? undefined : `The wagons have to be the numbers 1 to ${wagons.length}, each of them once.`),
  },
  same(got, want, { wagons }) {
    if (!Array.isArray(got) || got.length > 2 * wagons.length || !got.every((k) => Number.isInteger(k) && k >= 1 && k <= wagons.length)) return false
    return sorted(got.reduce(flip, wagons))
  },
  examples: [
    { in: { wagons: [2, 4, 3, 1] }, out: [3, 2, 4], why: 'Flip 3 gives 3, 4, 2, 1. Flip 2 gives 4, 3, 2, 1. Flip 4 turns the whole train: 1, 2, 3, 4. The list 2, 4, 2, 3, 2 leads there too, so it is right as well.' },
    { in: { wagons: [3, 1, 2] }, out: [3, 2], why: 'Flip 3 gives 2, 1, 3. Now wagon 3 is in its place, and flip 2 puts the other two right.' },
    { in: { wagons: [1, 2, 3, 4, 5] }, out: [], why: 'The train is in order already.' },
  ],
  limits: [
    { is: '1 to 100 wagons', so: 'There are more orders of 100 wagons than atoms in the universe. Trying out rows of flips works up to about 8 wagons.' },
    { is: 'At most 2 · n flips', met: () => true, so: 'So two flips for each wagon are enough. That is a hint, too.' },
  ],
  hints: [
    'A flip always moves the front, and what stands far behind is left in peace. So which place should be made right first, the first or the last?',
    'Say wagon n stands somewhere in the middle. There is one place from which a single flip takes it to the very end. Which one is it, and how does it get there?',
  ],
  asks: {
    views: { train: { type: 'row', label: 'the train, front on the left', bars: true, index: false } },
    *steps({ wagons }) {
      let train = wagons
      yield { say: 'Four wagons in the wrong order. The turntable is on the left, at wagon 2.', vars: {}, train: { cells: train } }
      yield { say: '4 and 3 cannot be swapped on their own. A flip always begins at the front.', vars: {}, train: { cells: train, tone: { bad: [1, 2] } } }
      for (const [i, k] of [3, 2, 4].entries()) {
        train = flip(train, k)
        yield { say: [`Flip 3: the first three wagons, 2, 4 and 3, now stand as 3, 4 and 2. Wagon 1 has not moved.`, 'Flip 2 turns only 3 and 4.', 'Flip 4 turns the whole train, and it is in order.'][i], vars: { flips: `[${[3, 2, 4].slice(0, i + 1).join(', ')}]` }, train: { cells: train, span: { turned: [0, k - 1] }, tone: { [i === 2 ? 'good' : 'pair']: range(0, k) } } }
      }
      yield { say: 'Asked for is the list of flips. It need not be the shortest one.', vars: { answer: '[3, 2, 4]' }, train: { cells: train, tone: { good: range(0, train.length) } } }
    },
  },
  cases: [
    { name: 'One wagon', in: { wagons: [1] } },
    { name: 'Two the wrong way round', in: { wagons: [2, 1] } },
    { name: 'The whole train is reversed', in: { wagons: [6, 5, 4, 3, 2, 1] } },
    { name: 'The largest stands in front', in: { wagons: [5, 1, 2, 3, 4] } },
    { name: 'The smallest stands at the end', in: { wagons: [2, 3, 4, 5, 1] } },
    { name: 'Only the front pair is wrong', in: { wagons: [2, 1, 3, 4, 5, 6] } },
    { name: 'Four flips are needed at least', in: { wagons: [3, 1, 4, 2] } },
  ],
  large: [15, 100],
  random: (r, n = r.int(2, 6)) => ({ wagons: r.shuffle(range(1, n + 1)) }),
  worst: (n) => ({ wagons: [...range(1, n + 1).filter((x) => x % 2 === 0), ...range(1, n + 1).filter((x) => x % 2)] }),

  approaches: [
    {
      id: 'every-row-of-flips',
      name: 'Try every row of flips, short ones first',
      time: 'O(n · nᵈ)', space: 'O(n · d)', growth: false,
      cost: 'Here d is the number of flips in the shortest answer. Each step has n − 1 flips to choose from. For 8 wagons and 9 flips that makes 40 million rows.',
      idea: [
        'Is the train in order after no flip at all? If not, try every single flip. Then all rows of two flips, then all rows of three. The first row that works is as short as possible.',
        'The rows are built by a function that calls itself: do one flip, then ask whether the rest can be done with one flip less. If not, take the flip back and try the next one.',
      ],
      right: 'For each length every possible row is tried, so no answer of that length is missed. All shorter lengths have failed before, so no shorter answer exists. The search ends, because every train can be sorted with a limited number of flips, as the next solution shows.',
      use: 'When the fewest flips are asked for and the train has up to about 8 wagons.',
      views: { train: { type: 'row', label: 'train before the last flip', bars: true, index: false }, results: { type: 'items', label: 'after each possible last flip' } },
      *steps({ wagons }) {
        const n = wagons.length, ks = range(2, n + 1), name = (train) => train.join(' ')
        const rows = (d) => (d ? rows(d - 1).flatMap((row) => ks.map((k) => [...row, k])) : [[]])
        if (sorted(wagons)) { yield { at: ['check', 'end'], say: 'The train is in order without any flip. The answer is the empty list.', vars: { left: 0 }, train: { cells: wagons, tone: { good: range(0, n) } }, results: { cells: [] } }; return [] }
        yield { at: ['check', 'more'], say: 'No flip at all? The train is not in order, so one flip must be allowed.', vars: { left: 0 }, train: { cells: wagons, tone: { bad: [wagons.findIndex((w, i) => w !== i + 1)] } }, results: { cells: [] } }
        for (let d = 1; ; d++) {
          // Only the last flip is drawn as a row of results, the flips before it have already been done.
          let found, tried = 0
          const starts = d > 5 ? [] : rows(d - 1), reach = (train, left) => {
            if (!left) { tried++; return sorted(train) ? [] : undefined }
            for (const k of ks) { const rest = reach(flip(train, k), left - 1); if (rest) return [k, ...rest] }
            return undefined
          }
          found = reach(wagons, d)
          const all = ks.length ** d, first = found ? found.slice(0, -1) : []
          const list = starts.length && starts.length <= 3 ? starts : [first]
          for (const before of list) {
            const train = before.reduce(flip, wagons), ends = ks.map((k) => flip(train, k)), hit = ends.findIndex(sorted)
            const come = before.length ? `After ${before.length === 1 ? 'flip' : 'the flips'} ${before.join(' and ').replace(/ and (?=.* and )/g, ', ')}` : ''
            if (!found && list.length === 1 && d > 1) { yield { at: 'more', say: `Rows of ${times(d)}: ${all.toLocaleString('en-US')} were tried, and none puts the train in order. Allow one more.`, vars: { left: d + 1 }, train: { cells: wagons }, results: { cells: [] } }; continue }
            yield { at: hit < 0 ? 'turn' : ['turn', 'check'], say: hit < 0 ? `${come || 'One flip'}: ${ends.length === 1 ? 'the only next flip does' : `the ${ends.length} possible ${come ? 'next ' : ''}flips do`} not put the train in order.` : `${come ? `${come}, ` : ''}${come ? 'flip' : 'Flip'} ${ks[hit]} puts the train in order.${list.length === 1 && d > 1 ? ` It was row number ${tried} of length ${d}.` : ''}`, vars: { left: d, flips: `[${[...before, ...(hit < 0 ? [] : [ks[hit]])].join(', ')}]` }, train: { cells: train, tone: { pair: range(0, before.at(-1) ?? 0) } }, results: { cells: ends.map(name), tone: hit < 0 ? { gone: range(0, ends.length) } : { gone: range(0, hit), good: [hit] } } }
            if (hit >= 0) break
          }
          if (!found) continue
          yield { at: 'end', say: `${found.length === 1 ? 'One flip is' : `${found.length} flips are`} enough, and fewer do not do it: ${found.join(', ')}.`, vars: { flips: `[${found.join(', ')}]` }, train: { cells: found.reduce(flip, wagons), tone: { good: range(0, n) } }, results: { cells: [] } }
          return found
        }
      },
      code: {
        python: `
def flips_to_sort(wagons):
    goal, flips = sorted(wagons), []

    def reach(train, left):
        if left == 0:
            return train == goal                 #@ check
        for k in range(2, len(train) + 1):
            flips.append(k)
            if reach(train[:k][::-1] + train[k:], left - 1):   #@ turn
                return True
            flips.pop()
        return False

    left = 0
    while not reach(wagons, left):
        left += 1                                #@ more
    return flips                                 #@ end
`,
        js: `
function flipsToSort(wagons) {
  const flips = [], inOrder = (train) => train.every((w, i) => w === i + 1);
  const reach = (train, left) => {
    if (left === 0) return inOrder(train);       //@ check
    for (let k = 2; k <= train.length; k++) {
      flips.push(k);
      const next = [...train.slice(0, k).reverse(), ...train.slice(k)];   //@ turn
      if (reach(next, left - 1)) return true;
      flips.pop();
    }
    return false;
  };
  let left = 0;
  while (!reach(wagons, left)) left++;           //@ more
  return flips;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<Integer> flipsToSort(int[] wagons) {
    List<Integer> flips = new ArrayList<>();
    int left = 0;
    while (!reach(wagons, left, flips)) left++;  //@ more
    return flips;                                //@ end
  }

  static boolean reach(int[] train, int left, List<Integer> flips) {
    if (left == 0) return inOrder(train);        //@ check
    for (int k = 2; k <= train.length; k++) {
      flips.add(k);
      int[] next = train.clone();
      for (int i = 0; i < k; i++) next[i] = train[k - 1 - i];   //@ turn
      if (reach(next, left - 1, flips)) return true;
      flips.remove(flips.size() - 1);
    }
    return false;
  }

  static boolean inOrder(int[] train) {
    for (int i = 0; i < train.length; i++) if (train[i] != i + 1) return false;
    return true;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool reach(vector<int>& train, int left, vector<int>& flips) {
  if (left == 0) return is_sorted(train.begin(), train.end());   //@ check
  for (int k = 2; k <= (int)train.size(); k++) {
    flips.push_back(k);
    reverse(train.begin(), train.begin() + k);   //@ turn
    if (reach(train, left - 1, flips)) return true;
    reverse(train.begin(), train.begin() + k);
    flips.pop_back();
  }
  return false;
}

vector<int> flipsToSort(vector<int> wagons) {
  vector<int> flips;
  int left = 0;
  while (!reach(wagons, left, flips)) left++;    //@ more
  return flips;                                  //@ end
}
`,
      },
    },
    {
      id: 'largest-first',
      name: 'Bring the largest wagon home with two flips',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each wagon one search and at most two flips, each along the part that is not finished. For 100 wagons that is about 15,000 small steps, and at most 198 flips.',
      idea: [
        'What a flip does not reach stays as it is. So finish the train from the back. The largest wagon belongs at the very end.',
        'A single flip takes a wagon to the end only if it stands in front. And a single flip takes any wagon to the front: the one that turns everything up to it. So first flip it to the front, then flip the whole unfinished part. It lands at the end of that part. From then on this place is never touched again.',
      ],
      right: 'After the two flips the largest wagon of the unfinished part stands at its end, where it belongs. All later flips are shorter, so they cannot reach it any more. The unfinished part gets shorter by one each time, until one wagon is left, and that one is in the only free place. With two flips for each of n − 1 wagons the list never gets longer than 2 · n.',
      use: 'The usual answer. The train is really turned, which makes the program easy to follow and to check.',
      views: { train: { type: 'row', label: 'train, front on the left', bars: true, index: false } },
      *steps({ wagons }) {
        const n = wagons.length, flips = []
        let train = wagons
        const show = (extra) => ({ vars: { flips: `[${flips.join(', ')}]`, ...extra } }), home = (size) => range(size, n)
        yield { at: 'begin', say: n > 1 ? `Begin at the back: wagon ${n} belongs at the end.` : 'A single wagon is always in order.', ...show(), train: { cells: train } }
        for (let size = n; size > 1; size--) {
          const place = train.indexOf(size) + 1
          if (place === size) { yield { at: ['find', 'home'], say: `Wagon ${size} stands at the end of the unfinished part already. No flip.`, ...show({ size, place }), train: { cells: train, tone: { good: home(size - 1) } } }; continue }
          yield { at: 'find', say: `The largest wagon that is not at home is ${size}. ${place > 1 ? `It is number ${place} from the front.` : 'It stands in front already, so the first flip can be left out.'}`, ...show({ size, place }), train: { cells: train, tone: { now: [place - 1], good: home(size) } } }
          if (place > 1) {
            train = flip(train, place); flips.push(place)
            yield { at: 'front', say: `Flip ${place}: everything up to wagon ${size} is turned. Now ${size} is in front.`, ...show({ size, place }), train: { cells: train, span: { turned: [0, place - 1] }, tone: { now: [0], pair: range(1, place), good: home(size) } } }
          }
          train = flip(train, size); flips.push(size)
          yield { at: 'back', say: `Flip ${size}: ${size === n ? 'the whole train' : 'the whole unfinished part'} is turned. Wagon ${size} moves from the front to its place and stays there.`, ...show({ size, place }), train: { cells: train, span: { turned: [0, size - 1] }, tone: { pair: range(0, size - 1), good: home(size - 1) } } }
        }
        yield { at: 'end', say: `Wagon 1 is left, in the only free place. ${times(flips.length)} in all${flips.length ? `: ${flips.join(', ')}` : ''}.`, ...show(), train: { cells: train, tone: { good: range(0, n) } } }
        return flips
      },
      code: {
        python: `
def flips_to_sort(wagons):
    train, flips = list(wagons), []              #@ begin
    for size in range(len(train), 1, -1):
        place = train.index(size) + 1            #@ find
        if place == size:
            continue                             #@ home
        if place > 1:
            train[:place] = train[:place][::-1]  #@ front
            flips.append(place)                  #@ front
        train[:size] = train[:size][::-1]        #@ back
        flips.append(size)                       #@ back
    return flips                                 #@ end
`,
        js: `
function flipsToSort(wagons) {
  const train = [...wagons], flips = [];         //@ begin
  const turn = (k) => {
    for (let i = 0, j = k - 1; i < j; i++, j--) [train[i], train[j]] = [train[j], train[i]];
    flips.push(k);
  };
  for (let size = train.length; size > 1; size--) {
    const place = train.indexOf(size) + 1;       //@ find
    if (place === size) continue;                //@ home
    if (place > 1) turn(place);                  //@ front
    turn(size);                                  //@ back
  }
  return flips;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<Integer> flipsToSort(int[] wagons) {
    int[] train = wagons.clone();                //@ begin
    List<Integer> flips = new ArrayList<>();
    for (int size = train.length; size > 1; size--) {
      int place = 1;
      while (train[place - 1] != size) place++;  //@ find
      if (place == size) continue;               //@ home
      if (place > 1) turn(train, place, flips);  //@ front
      turn(train, size, flips);                  //@ back
    }
    return flips;                                //@ end
  }

  static void turn(int[] train, int k, List<Integer> flips) {
    for (int i = 0, j = k - 1; i < j; i++, j--) {
      int wagon = train[i];
      train[i] = train[j];
      train[j] = wagon;
    }
    flips.add(k);
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> flipsToSort(vector<int> train) {
  vector<int> flips;                             //@ begin
  auto turn = [&](int k) {
    reverse(train.begin(), train.begin() + k);
    flips.push_back(k);
  };
  for (int size = train.size(); size > 1; size--) {
    int place = find(train.begin(), train.end(), size) - train.begin() + 1;   //@ find
    if (place == size) continue;                 //@ home
    if (place > 1) turn(place);                  //@ front
    turn(size);                                  //@ back
  }
  return flips;                                  //@ end
}
`,
      },
    },
    {
      id: 'follow-one-wagon',
      name: 'Leave the train alone and follow each wagon',
      time: 'O(n²)', space: 'O(1)',
      cost: 'For each wagon the flips noted so far are gone through once, at most 2 · n of them. Besides the answer nothing is stored, not even a copy of the train.',
      idea: [
        'To know the next two flips, only one thing is needed: where does this wagon stand now? Its place at the beginning is known, and all flips so far are noted. So follow this one wagon through them.',
        'A flip of k turns the first k places. Place 1 becomes k, place 2 becomes k − 1, and in general `place` becomes `k + 1 − place`. If the wagon stands behind the first k, the flip does nothing to it. So a small subtraction takes the place of moving many wagons.',
      ],
      right: 'After a flip of k the wagon at place p of the first k has as many wagons in front of it as it had behind it within these k, that is k − p. So its new place is k + 1 − p. Done for each flip in turn, this gives the same place that would be found in the real train. So the flips are the same as in the solution before.',
      use: 'When moving the elements is expensive or not allowed, for example in a plan that is worked out before anything is moved.',
      views: { wagons: { type: 'grid', label: 'wagons as given, with their places' }, path: { type: 'grid', label: 'place of this wagon after each flip so far' } },
      *steps({ wagons }) {
        const n = wagons.length, flips = [], places = range(1, n + 1)
        const given = (size) => ({ rows: [wagons], top: places, tone: size ? { now: [[0, wagons.indexOf(size)]] } : {} })
        const path = (list, tone = {}) => ({ rows: [[...list, ...flips.slice(list.length - 1).map(() => '')]], top: ['start', ...flips.map((k) => `${k}`)], left: ['place'], tone })
        const show = (extra) => ({ vars: { flips: `[${flips.join(', ')}]`, ...extra } })
        yield { at: 'begin', say: n > 1 ? 'The train will not be touched. Only the flips are noted, and there are none yet.' : 'One wagon needs no flip.', ...show(), wagons: given(), path: path(['']) }
        for (let size = n; size > 1; size--) {
          let place = wagons.indexOf(size) + 1
          const seen = [place]
          yield { at: 'start', say: `Where is wagon ${size} now? At the beginning it stood at place ${place}.${flips.length ? ' Follow it through the flips.' : ' No flip has moved it yet.'}`, ...show({ size, place }), wagons: given(size), path: path(seen, { now: [[0, 0]] }) }
          for (const k of flips) {
            const old = place, moved = place <= k
            if (moved) place = k + 1 - place
            seen.push(place)
            yield { at: moved ? ['look', 'follow'] : 'look', say: moved ? `Flip ${k} turned the first ${k} places. Place ${old} was among them, so it became ${k} + 1 − ${old} = ${place}.` : `Flip ${k} turned only the first ${k} places. Place ${old} is behind them, so nothing changed.`, ...show({ size, place }), wagons: given(size), path: path(seen, { [moved ? 'now' : 'pair']: [[0, seen.length - 1]] }) }
          }
          if (place === size) { yield { at: 'home', say: `Wagon ${size} is at place ${size} by now. That is where it belongs, so no flip.`, ...show({ size, place }), wagons: given(size), path: path(seen, { good: [[0, seen.length - 1]] }) }; continue }
          const last = seen.length - 1
          if (place > 1) flips.push(place)
          flips.push(size)
          yield { at: place > 1 ? ['two', 'note'] : 'note', say: place > 1 ? `Wagon ${size} is at place ${place}. Note flip ${place}, which takes it to the front, and flip ${size}, which takes it home.` : `Wagon ${size} is in front. Note flip ${size}, which takes it home.`, ...show({ size, place }), wagons: given(size), path: path(seen, { good: [[0, last]] }) }
        }
        yield { at: 'end', say: `${times(flips.length)}${flips.length ? `: ${flips.join(', ')}` : ''}. No wagon has been moved to find that out.`, ...show(), wagons: given(), path: path(['']) }
        return flips
      },
      code: {
        python: `
def flips_to_sort(wagons):
    flips = []                                   #@ begin
    for size in range(len(wagons), 1, -1):
        place = wagons.index(size) + 1           #@ start
        for k in flips:
            if place <= k:                       #@ look
                place = k + 1 - place            #@ follow
        if place == size:
            continue                             #@ home
        if place > 1:                            #@ two
            flips.append(place)                  #@ two
        flips.append(size)                       #@ note
    return flips                                 #@ end
`,
        js: `
function flipsToSort(wagons) {
  const flips = [];                              //@ begin
  for (let size = wagons.length; size > 1; size--) {
    let place = wagons.indexOf(size) + 1;        //@ start
    for (const k of flips) {
      if (place <= k)                            //@ look
        place = k + 1 - place;                   //@ follow
    }
    if (place === size) continue;                //@ home
    if (place > 1) flips.push(place);            //@ two
    flips.push(size);                            //@ note
  }
  return flips;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<Integer> flipsToSort(int[] wagons) {
    List<Integer> flips = new ArrayList<>();     //@ begin
    for (int size = wagons.length; size > 1; size--) {
      int place = 1;
      while (wagons[place - 1] != size) place++; //@ start
      for (int k : flips) {
        if (place <= k)                          //@ look
          place = k + 1 - place;                 //@ follow
      }
      if (place == size) continue;               //@ home
      if (place > 1) flips.add(place);           //@ two
      flips.add(size);                           //@ note
    }
    return flips;                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> flipsToSort(const vector<int>& wagons) {
  vector<int> flips;                             //@ begin
  for (int size = wagons.size(); size > 1; size--) {
    int place = 1;
    while (wagons[place - 1] != size) place++;   //@ start
    for (int k : flips) {
      if (place <= k)                            //@ look
        place = k + 1 - place;                   //@ follow
    }
    if (place == size) continue;                 //@ home
    if (place > 1) flips.push_back(place);       //@ two
    flips.push_back(size);                       //@ note
  }
  return flips;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Turns the whole train for every wagon',
      js: `
function flipsToSort(wagons) {
  const train = [...wagons], flips = [], n = train.length;
  const turn = (k) => { train.splice(0, k, ...train.slice(0, k).reverse()); flips.push(k); };
  for (let size = n; size > 1; size--) {
    const place = train.indexOf(size) + 1;
    if (place === size) continue;
    if (place > 1) turn(place);
    turn(n);
  }
  return flips;
}
`,
    },
    {
      name: 'Does the two flips in the wrong order',
      js: `
function flipsToSort(wagons) {
  const train = [...wagons], flips = [];
  const turn = (k) => { train.splice(0, k, ...train.slice(0, k).reverse()); flips.push(k); };
  for (let size = train.length; size > 1; size--) {
    const place = train.indexOf(size) + 1;
    if (place === size) continue;
    turn(size);
    if (place > 1) turn(place);
  }
  return flips;
}
`,
    },
    {
      name: 'Takes every place from the train as it was given',
      js: `
function flipsToSort(wagons) {
  const flips = [];
  for (let size = wagons.length; size > 1; size--) {
    const place = wagons.indexOf(size) + 1;
    if (place === size) continue;
    if (place > 1) flips.push(place);
    flips.push(size);
  }
  return flips;
}
`,
    },
    {
      name: 'Counts the places from 0',
      js: `
function flipsToSort(wagons) {
  const train = [...wagons], flips = [];
  const turn = (k) => { train.splice(0, k, ...train.slice(0, k).reverse()); flips.push(k); };
  for (let size = train.length; size > 1; size--) {
    const place = train.indexOf(size);
    if (place === size - 1) continue;
    if (place > 0) turn(place);
    turn(size);
  }
  return flips;
}
`,
    },
  ],
  mistakes: [
    { title: 'Turning the finished part again', text: 'The second flip may only reach as far as the unfinished part. Turning all wagons moves the ones that are at home back to the front.', wrong: 'Turns the whole train for every wagon', shows: { wagons: [2, 1, 3] } },
    { title: 'Doing the two flips the other way round', text: 'First to the front, then to the end. If the whole part is turned first, the wagon stands somewhere else, and the second flip misses it.', wrong: 'Does the two flips in the wrong order', shows: { wagons: [1, 3, 2] } },
    { title: 'Forgetting that the flips move everything', text: 'Two flips for wagon 5 also move wagon 4. Whoever works without turning the train has to follow each wagon through all flips noted before.', wrong: 'Takes every place from the train as it was given', shows: { wagons: [3, 1, 2] } },
    { title: 'Mixing up the place and the number of wagons', text: 'In the list the first wagon has index 0, but a flip counts wagons. To turn everything up to index 2 you need flip 3.', wrong: 'Counts the places from 0', shows: { wagons: [1, 3, 2] } },
    { title: 'Beginning with the smallest wagon', text: 'It looks natural to put wagon 1 in front first. But every later flip moves the front, so wagon 1 leaves its place at once. Only the back is out of reach.' },
  ],
  questions: [
    { q: 'Does this give the fewest flips?', a: 'No. For 2, 4, 3, 1 it takes five flips where three are enough. It only makes sure that there are never more than two for each wagon.' },
    { q: 'Is there a quick way to find the fewest?', a: 'None is known. It has been proved that the problem is as hard as many famous ones for which nobody has a quick way. For short trains a search through all orders does it.' },
    { q: 'How can the number of flips be cut a little?', a: 'Leave out flips that change nothing, as here. Then the last two wagons need one flip at most, which makes 2 · n − 3 in the worst case.' },
    { q: 'Where does such a move occur outside of puzzles?', a: 'In biology: pieces of a chromosome can get turned round in the course of time. The number of turns between two species tells something about how closely they are related.' },
    { q: 'What if equal numbers may occur?', a: 'The way stays the same. Look for the largest value in the unfinished part. If it is there more than once, take the one furthest back: it may be at home already, and that saves two flips.' },
  ],
  related: ['fewest-swaps-to-sort', 'rebuild-the-line-by-height', 'three-simple-ways-to-sort'],
}
