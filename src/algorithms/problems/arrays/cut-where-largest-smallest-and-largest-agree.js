const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const houses = (n) => `${n} ${n === 1 ? 'house' : 'houses'}`
const beforeOf = (heights) => heights.reduce((list, x) => [...list, Math.max(x, list[list.length - 1] ?? 0)], [])
const behindOf = (heights) => beforeOf([...heights].reverse()).reverse()
// A line over all houses at this height
const lineAt = (y, n) => ({ line: [0, n - 1, 'now', [y, y]] })
// Is this cut right? Any right one is accepted.
const fits = (cut, heights) => {
  if (!Array.isArray(cut) || cut.length !== 3 || !cut.every((x) => Number.isInteger(x) && x > 0) || cut[0] + cut[1] + cut[2] !== heights.length) return false
  const top = (a, b) => heights.slice(a, b).reduce((m, x) => (x > m ? x : m), 0), low = (a, b) => heights.slice(a, b).reduce((m, x) => (x < m ? x : m), Infinity)
  const line = top(0, cut[0])
  return low(cut[0], cut[0] + cut[1]) === line && top(cut[0] + cut[1], heights.length) === line
}

export default {
  rank: 1014,
  title: 'Cut where largest, smallest and largest agree',
  known: ['sparse table'],
  also: ['array partition max min max', 'split array into three parts with equal max min max', 'max of prefix equals min of middle equals max of suffix'],
  level: 'hard',
  sections: ['binary-search', 'range-queries'],
  parts: { arrays: 'best-subarray', 'range-queries': 'sum-minimum-gcd' },
  tags: ['monotonic stack', 'sparse table', 'binary search'],
  topics: ['arrays'],
  about: 'Cut a long photo of a street into three pictures, so that one line fits the tallest house outside and the lowest in the middle.',

  task: [
    'You have a long photo of a street. `heights` says how high each house is, from left to right. You want to cut the photo into three pictures that hang side by side, with at least one house in each. No house is cut through.',
    'One line is to run through all three pictures at the same height. On the left and on the right the tallest house has to reach exactly up to this line. In the middle the lowest house has to.',
    'Return how many houses are in the left, the middle and the right picture. If there are several ways, any of them is right. If there is none, return an empty list.',
  ],
  call: {
    name: 'cutThePhoto',
    takes: { heights: { type: 'int[]', label: 'Height of each house', min: 1, max: 1000000000, least: 3, upTo: 150000, most: 10 } },
    gives: 'int[]',
  },
  same: (got, want, { heights }) => (want.length ? fits(got, heights) : Array.isArray(got) && got.length === 0),
  examples: [
    { in: { heights: [6, 3, 9, 7, 6, 6, 4, 2, 5, 5] }, out: [2, 3, 5], why: 'The line is at 6. The tallest of 6 3 has 6, the lowest of 9 7 6 has 6, and the tallest of 6 4 2 5 5 has 6.' },
    { in: { heights: [5, 2, 7, 3, 5] }, out: [], why: 'With 5 2 on the left and 3 5 on the right the line would be at 5, but the only house left for the middle has 7.' },
    { in: { heights: [4, 4, 4, 4] }, out: [1, 1, 2], why: 'All houses reach the line, so every cut is right. 1 2 1 and 2 1 1 are accepted as well.' },
  ],
  limits: [
    { is: '3 to 150,000 houses', so: 'That makes more than 11 billion ways to place the two cuts.' },
    { is: 'Heights from 1 to 1,000,000,000', so: 'There is no use in trying every height for the line. Only heights that occur come into question.' },
  ],
  hints: [
    'Fix the first cut. Then you know the line. What happens to the lowest house of the middle and to the tallest on the right when you move the second cut to the right?',
    'Both can only get lower. So one look at a second cut tells you on which side of it you have to go on. Which question do you have to answer quickly for that?',
    'Or begin in the middle: pick the house that is to be the lowest there. How far can the middle picture reach on both sides, and how many choices are really left for each cut?',
  ],
  asks: {
    views: { heights: { type: 'row', bars: true, index: false, label: 'the houses of the street' } },
    *steps({ heights }) {
      const n = heights.length, draw = (say, tone = {}, y) => ({ say, heights: { cells: heights, tone, span: y ? lineAt(y, n) : {} } })
      yield draw('A street with ten houses. Two cuts make three pictures out of it.')
      yield draw('Cut behind the second house. The tallest on the left has 6, so the line has to be at 6.', { pair: [0, 1] }, 6)
      yield draw('Now cut behind the fourth. In the middle are 9 and 7, and neither ends at the line. That does not fit.', { pair: [0, 1], bad: [2, 3] }, 6)
      yield draw('One house more, and the lowest in the middle has 6. The others there rise above the line.', { pair: [0, 1], now: [2, 3], good: [4] }, 6)
      yield draw('On the right the tallest has 6 too. The line fits all three pictures: 2, 3 and 5 houses.', { pair: [0, 1, 5, 6, 7, 8, 9], now: [2, 3, 4] }, 6)
    },
  },
  hidden: [
    { name: 'Three houses, all alike', in: { heights: [8, 8, 8] }, breaks: 'Giving the middle picture everything that is high enough. Then nothing is left for the other two.', catches: ['Takes only the widest middle picture'] },
    { name: 'No picture may be empty', in: { heights: [6, 9, 6] }, breaks: 'Counting an empty picture as one that fits. With the whole photo in the middle the lowest house has 6, but the others show nothing.', catches: ['Lets a picture stay empty'] },
    { name: 'The middle wants one house more', in: { heights: [4, 7, 4, 2, 4, 3] }, breaks: 'Taking the first second cut with a right picture that is low enough. Then only the 7 is in the middle, and the line at 4 is missing there.', catches: ['Takes the first second cut that is low enough on the right'] },
    { name: 'A low house behind the tallest', in: { heights: [5, 3, 6, 5, 7, 2, 5] }, breaks: 'Cutting right behind the house that sets the line. The 3 has to go to the left picture as well, or it spoils the middle.', catches: ['Cuts only right behind a new tallest house'] },
    { name: 'A dip near the end', in: { heights: [5, 9, 5, 3, 5] }, breaks: 'Moving both cuts inwards at the same time. Only the second one has to move, past the 3.', catches: ['Moves both cuts inwards from the ends'] },
    { name: 'Three times, but no way', in: { heights: [4, 4, 1, 6, 4] }, breaks: 'Cutting around any height that is there three times. Between the second and the third 4 stands a house with 1.', catches: ['Takes any height that is there three times'] },
    { name: 'The smallest and the largest height', in: { heights: [1, 1, 1000000000, 1, 1] }, breaks: 'Cutting only where a lower house follows. Nothing is lower than 1 here, and still 1 2 2 is right.', catches: ['Takes only the widest middle picture'] },
    { name: 'Largest size, uphill and down again', size: 150000, make: (r, n) => ({ heights: range(0, n).map((i) => Math.min(i, n - 1 - i) + 1) }), want: () => [], breaks: 'Trying every pair of cuts. For each first cut on the way up there is a right picture of the same height, but the middle stays above both.', catches: ['every-pair'] },
    { name: 'Largest size, one way at the very end', size: 150000, make: (r, n) => ({ heights: [...r.ints(n - 5, 1, 599999999), 600000000, 600000000, 600000009, 2, 600000000] }), want: ({ heights: { length: n } }) => [n - 4, 2, 2], breaks: 'Trying every pair of cuts. And here one house at the line has to go to the left picture, one has to stay.', catches: ['every-pair', 'Takes only the widest middle picture'] },
    { name: 'Largest size, downhill and up again', size: 150000, make: (r, n) => ({ heights: range(0, n).map((i) => Math.max(i, n - 1 - i) + 1) }), want: () => [], breaks: 'Trying every pair of cuts. The line is always at the first house, and everything in the middle lies below it.', catches: ['every-pair'] },
    { name: 'Largest size, all alike', size: 150000, make: (r, n) => ({ heights: Array(n).fill(1000000000) }), breaks: 'Looking for a lower house by walking. There is none, so each of the 150,000 walks would go to the end of the street.', catches: ['Takes only the widest middle picture'] },
    { name: 'Largest size, by chance', size: 150000, make: 'random', breaks: 'Trying every pair of cuts. With so many different heights there is none that fits.', catches: ['every-pair'] },
  ],
  random: (r, n = r.int(3, 9)) => { const high = n > 9 ? 1000000000 : r.pick([2, 3, 4, 6]); return { heights: r.ints(Math.max(3, n), 1, high) } },
  worst: (n) => ({ heights: range(0, Math.max(3, n)).map((i) => Math.min(i, Math.max(3, n) - 1 - i) + 1) }),

  approaches: [
    {
      id: 'every-pair',
      name: 'Try every pair of cuts',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each of the n − 2 first cuts is tried with all second cuts behind it. For 150,000 houses these are about 11 billion pairs.',
      idea: [
        'The first cut fixes the line: it has to be at the tallest house of the left picture.',
        'Then move the second cut from house to house to the right and carry the lowest house of the middle along. The tallest house on the right is needed for every cut, so write it down once for each house, from the back.',
      ],
      right: 'Two cuts describe a way completely. Every first cut is combined with every second one behind it, and all three heights are exact: the line and the lowest of the middle are carried along, the tallest on the right was worked out before. So no way is missed.',
      use: 'For some thousand houses, and to check the quick ways.',
      views: { heights: { type: 'row', bars: true, index: false, label: 'heights' }, behind: { type: 'row', index: false, label: 'behind: tallest from here to the end' } },
      *steps({ heights }) {
        const n = heights.length, behind = behindOf(heights)
        let line = 0
        yield { at: 'behind', say: 'From the back, write down for each house how high the tallest is from there to the end.', heights: { cells: heights }, behind: { cells: behind, tone: { now: range(0, n) } } }
        for (let a = 1; a < n - 1; a++) {
          line = Math.max(line, heights[a - 1])
          const lows = range(a + 1, n).map((b) => Math.min(...heights.slice(a, b))), b = range(a + 1, n).find((q, i) => lows[i] === line && behind[q] === line)
          const noRight = behind.slice(a + 1).every((x) => x !== line), spoils = noRight ? [] : range(a, n).filter((q) => heights[q] < line).slice(0, 1)
          const why = noRight ? `No right picture has its tallest at ${line}.` : lows.every((x) => x !== line) ? `No middle picture has its lowest at ${line}.` : 'The middle fits for some second cuts and the right for others, but never both.'
          yield {
            at: 'first', say: `${houses(a)} on the left. ${a > 1 ? 'The tallest of them' : 'It'} has ${line}, so the line is there. The second cut can be anywhere behind it.`, vars: { a, line },
            heights: { cells: heights, tone: { pair: range(0, a) }, span: lineAt(line, n) }, behind: { cells: behind, tone: {} },
          }
          yield {
            at: ['second', ...(b ? ['found'] : [])],
            say: b ? `Behind house ${b} it fits: the lowest of the middle and the tallest on the right both have ${line}.` : `${why} So the first cut is at the wrong place.`,
            vars: { a, line, ...(b ? { b } : {}) },
            heights: { cells: heights, tone: { pair: [...range(0, a), ...(b ? range(b, n) : [])], ...(b ? { now: range(a, b) } : { bad: spoils }) }, span: lineAt(line, n) },
            behind: { cells: behind, tone: b ? { good: [b] } : noRight ? { bad: range(a + 1, n) } : {} },
          }
          if (b) return [a, b - a, n - b]
        }
        yield { at: 'none', say: 'All pairs of cuts have been tried. There is no way.', heights: { cells: heights, tone: {}, span: {} }, behind: { cells: behind, tone: {} } }
        return []
      },
      code: {
        python: `
def cut_the_photo(heights):
    n = len(heights)                               #@ behind
    behind = heights[:]                            #@ behind
    for i in range(n - 2, -1, -1):                 #@ behind
        behind[i] = max(behind[i], behind[i + 1])  #@ behind
    line = 0
    for a in range(1, n - 1):
        line = max(line, heights[a - 1])           #@ first
        low = heights[a]                           #@ first
        for b in range(a + 1, n):                  #@ second
            low = min(low, heights[b - 1])         #@ second
            if low == line and behind[b] == line:  #@ second
                return [a, b - a, n - b]           #@ found
    return []                                      #@ none
`,
        js: `
function cutThePhoto(heights) {
  const n = heights.length, behind = [...heights];  //@ behind
  for (let i = n - 2; i >= 0; i--) {               //@ behind
    behind[i] = Math.max(behind[i], behind[i + 1]);  //@ behind
  }
  let line = 0;
  for (let a = 1; a < n - 1; a++) {
    line = Math.max(line, heights[a - 1]);         //@ first
    let low = heights[a];                          //@ first
    for (let b = a + 1; b < n; b++) {              //@ second
      low = Math.min(low, heights[b - 1]);         //@ second
      if (low === line && behind[b] === line) {    //@ second
        return [a, b - a, n - b];                  //@ found
      }
    }
  }
  return [];                                       //@ none
}
`,
        java: `
class Solution {
  static int[] cutThePhoto(int[] heights) {
    int n = heights.length;                        //@ behind
    int[] behind = heights.clone();                //@ behind
    for (int i = n - 2; i >= 0; i--) {             //@ behind
      behind[i] = Math.max(behind[i], behind[i + 1]);  //@ behind
    }
    int line = 0;
    for (int a = 1; a < n - 1; a++) {
      line = Math.max(line, heights[a - 1]);       //@ first
      int low = heights[a];                        //@ first
      for (int b = a + 1; b < n; b++) {            //@ second
        low = Math.min(low, heights[b - 1]);       //@ second
        if (low == line && behind[b] == line) {    //@ second
          return new int[] {a, b - a, n - b};      //@ found
        }
      }
    }
    return new int[0];                             //@ none
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> cutThePhoto(const vector<int>& heights) {
  int n = heights.size();                          //@ behind
  vector<int> behind = heights;                    //@ behind
  for (int i = n - 2; i >= 0; i--) {               //@ behind
    behind[i] = max(behind[i], behind[i + 1]);     //@ behind
  }
  int line = 0;
  for (int a = 1; a < n - 1; a++) {
    line = max(line, heights[a - 1]);              //@ first
    int low = heights[a];                          //@ first
    for (int b = a + 1; b < n; b++) {              //@ second
      low = min(low, heights[b - 1]);              //@ second
      if (low == line && behind[b] == line) {      //@ second
        return {a, b - a, n - b};                  //@ found
      }
    }
  }
  return {};                                       //@ none
}
`,
      },
    },
    {
      id: 'halve-second-cut',
      name: 'Find the second cut by halving',
      time: 'O(n log n)', space: 'O(n log n)',
      cost: 'The table has 18 rows for 150,000 houses. For each first cut the second one is found with 18 looks at most, and a look takes two numbers from the table.',
      idea: [
        'Fix the first cut, and with it the line. Move the second cut to the right: the middle gets more houses, so its lowest can only sink. The right picture loses houses, so its tallest can only sink too.',
        'So a second cut that does not fit says where to go. If the right picture is too high, or no house in the middle comes down to the line, the cut has to go right. If the right picture is too low, or the middle has a house below the line, it has to go left.',
        'For that you need the lowest house of any stretch at once. Write down the lowest of every 1, 2, 4, 8 and so on neighbours. Two such blocks, one from each end, cover any stretch.',
      ],
      right: 'Say the right picture is too high for some second cut. Then it is at least as high for every cut further left, because these keep all its houses. So no cut to the left can fit, and they may be left out. The same holds for the other three cases. Should two of them point to different sides, then no cut fits at all, and it does not matter which way the search goes. The two blocks may overlap: a house that is looked at twice doesn’t change the lowest.',
      use: 'When one cut is fixed and everything else moves in one direction only. The table helps with any question for the smallest value of a range.',
      views: { heights: { type: 'row', bars: true, index: false, label: 'heights' }, behind: { type: 'row', index: false, label: 'behind: tallest from here to the end' } },
      *steps({ heights }) {
        const n = heights.length, behind = behindOf(heights)
        let line = 0
        yield { at: ['behind', 'table'], say: 'Write down the tallest from each house to the end, and the lowest of every 1, 2, 4 and 8 neighbours as far as they fit.', heights: { cells: heights }, behind: { cells: behind, tone: { now: range(0, n) } } }
        for (let a = 1; a < n - 1; a++) {
          line = Math.max(line, heights[a - 1])
          let low = a + 1, high = n - 1, first = true
          while (low <= high) {
            const b = (low + high) >> 1, middle = Math.min(...heights.slice(a, b)), tall = behind[b]
            const way = tall > line || middle > line ? 'right' : tall < line || middle < line ? 'left' : 'found'
            const why = tall > line ? `the right picture goes up to ${tall}. Too high, so cut further right.` : middle > line ? `in the middle nothing comes down to ${line}. Cut further right.`
              : tall < line ? `the right picture only goes up to ${tall}. Cut further left.` : middle < line ? `in the middle there is a house with ${middle}. Too low, so cut further left.` : 'the line fits all three pictures.'
            yield {
              at: [...(first ? ['first'] : []), 'look', way],
              say: `${first ? `${houses(a)} on the left: the line is at ${line}. ` : ''}Second cut behind house ${b}: ${why}`,
              vars: { a, line, b },
              heights: { cells: heights, tone: { pair: [...range(0, a), ...range(b, n)].filter((i) => heights[i] <= line), now: range(a, b).filter((i) => heights[i] >= line), bad: range(0, n).filter((i) => (i >= a && i < b ? heights[i] < line : heights[i] > line)) }, span: lineAt(line, n) },
              behind: { cells: behind, tone: { [tall === line ? 'good' : 'bad']: [b], gone: range(0, n).filter((i) => i < low || i > high) } },
            }
            if (way === 'found') return [a, b - a, n - b]
            if (way === 'right') low = b + 1; else high = b - 1
            first = false
          }
        }
        yield { at: 'none', say: 'Each first cut has been tried, and none has a second one that fits.', heights: { cells: heights, tone: {}, span: {} }, behind: { cells: behind, tone: {} } }
        return []
      },
      code: {
        python: `
def cut_the_photo(heights):
    n = len(heights)                               #@ behind
    behind = heights[:]                            #@ behind
    for i in range(n - 2, -1, -1):                 #@ behind
        behind[i] = max(behind[i], behind[i + 1])  #@ behind
    lowest, size = [heights], 1                    #@ table
    while 2 * size <= n:                           #@ table
        row = lowest[-1]                           #@ table
        lowest.append([min(row[i], row[i + size]) for i in range(n - 2 * size + 1)])  #@ table
        size *= 2                                  #@ table
    line = 0
    for a in range(1, n - 1):
        line = max(line, heights[a - 1])           #@ first
        low, high = a + 1, n - 1                   #@ first
        while low <= high:
            b = (low + high) // 2                  #@ look
            k = (b - a).bit_length() - 1           #@ look
            middle = min(lowest[k][a], lowest[k][b - (1 << k)])  #@ look
            if behind[b] > line or middle > line:  #@ look
                low = b + 1                        #@ right
            elif behind[b] < line or middle < line:  #@ left found
                high = b - 1                       #@ left
            else:
                return [a, b - a, n - b]           #@ found
    return []                                      #@ none
`,
        js: `
function cutThePhoto(heights) {
  const n = heights.length, behind = [...heights];  //@ behind
  for (let i = n - 2; i >= 0; i--) {               //@ behind
    behind[i] = Math.max(behind[i], behind[i + 1]);  //@ behind
  }
  const lowest = [heights];                        //@ table
  for (let size = 1; 2 * size <= n; size *= 2) {   //@ table
    const row = lowest[lowest.length - 1], next = [];  //@ table
    for (let i = 0; i + 2 * size <= n; i++) next.push(Math.min(row[i], row[i + size]));  //@ table
    lowest.push(next);                             //@ table
  }
  let line = 0;
  for (let a = 1; a < n - 1; a++) {
    line = Math.max(line, heights[a - 1]);         //@ first
    let low = a + 1, high = n - 1;                 //@ first
    while (low <= high) {
      const b = (low + high) >> 1;                 //@ look
      const k = 31 - Math.clz32(b - a);            //@ look
      const middle = Math.min(lowest[k][a], lowest[k][b - (1 << k)]);  //@ look
      if (behind[b] > line || middle > line) {     //@ look
        low = b + 1;                               //@ right
      } else if (behind[b] < line || middle < line) {  //@ left found
        high = b - 1;                              //@ left
      } else {
        return [a, b - a, n - b];                  //@ found
      }
    }
  }
  return [];                                       //@ none
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] cutThePhoto(int[] heights) {
    int n = heights.length;                        //@ behind
    int[] behind = heights.clone();                //@ behind
    for (int i = n - 2; i >= 0; i--) {             //@ behind
      behind[i] = Math.max(behind[i], behind[i + 1]);  //@ behind
    }
    List<int[]> lowest = new ArrayList<>();        //@ table
    lowest.add(heights);                           //@ table
    for (int size = 1; 2 * size <= n; size *= 2) {  //@ table
      int[] row = lowest.get(lowest.size() - 1), next = new int[n - 2 * size + 1];  //@ table
      for (int i = 0; i < next.length; i++) next[i] = Math.min(row[i], row[i + size]);  //@ table
      lowest.add(next);                            //@ table
    }
    int line = 0;
    for (int a = 1; a < n - 1; a++) {
      line = Math.max(line, heights[a - 1]);       //@ first
      int low = a + 1, high = n - 1;               //@ first
      while (low <= high) {
        int b = (low + high) / 2;                  //@ look
        int k = 31 - Integer.numberOfLeadingZeros(b - a);  //@ look
        int middle = Math.min(lowest.get(k)[a], lowest.get(k)[b - (1 << k)]);  //@ look
        if (behind[b] > line || middle > line) {   //@ look
          low = b + 1;                             //@ right
        } else if (behind[b] < line || middle < line) {  //@ left found
          high = b - 1;                            //@ left
        } else {
          return new int[] {a, b - a, n - b};      //@ found
        }
      }
    }
    return new int[0];                             //@ none
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> cutThePhoto(const vector<int>& heights) {
  int n = heights.size();                          //@ behind
  vector<int> behind = heights;                    //@ behind
  for (int i = n - 2; i >= 0; i--) {               //@ behind
    behind[i] = max(behind[i], behind[i + 1]);     //@ behind
  }
  vector<vector<int>> lowest = {heights};          //@ table
  for (int size = 1; 2 * size <= n; size *= 2) {   //@ table
    const vector<int>& row = lowest.back();        //@ table
    vector<int> next(n - 2 * size + 1);            //@ table
    for (int i = 0; i + 2 * size <= n; i++) next[i] = min(row[i], row[i + size]);  //@ table
    lowest.push_back(next);                        //@ table
  }
  int line = 0;
  for (int a = 1; a < n - 1; a++) {
    line = max(line, heights[a - 1]);              //@ first
    int low = a + 1, high = n - 1;                 //@ first
    while (low <= high) {
      int b = (low + high) / 2;                    //@ look
      int k = 31 - __builtin_clz(b - a);           //@ look
      int middle = min(lowest[k][a], lowest[k][b - (1 << k)]);  //@ look
      if (behind[b] > line || middle > line) {     //@ look
        low = b + 1;                               //@ right
      } else if (behind[b] < line || middle < line) {  //@ left found
        high = b - 1;                              //@ left
      } else {
        return {a, b - a, n - b};                  //@ found
      }
    }
  }
  return {};                                       //@ none
}
`,
      },
    },
    {
      id: 'lowest-in-the-middle',
      name: 'Ask each house to be the lowest in the middle',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each house is asked once. The searches for the next lower house jump over houses that are out of the question, so all of them together take fewer than 2n jumps.',
      idea: [
        'Begin in the middle. Pick one house and say that it is the lowest of the middle picture. Then the line is at its height, and the middle can only reach as far as no house is lower.',
        'So on the left the picture has to go up to the nearest lower house at least. If its tallest house is at the line there, this cut fits. If the tallest is still below the line, it may take one more house, which then has to be exactly as high as the line. To take even more houses brings nothing new.',
        'On the right it is the same. That leaves two places for each cut, and for both the tallest house is known from a walk beforehand.',
      ],
      right: 'Take any right way, and a house that is the lowest in its middle. The nearest lower house on the left has to be in the left picture, because it would spoil the middle. From there to the chosen house nobody is below the line. So if the left picture goes further than the lower house, each house it takes along is exactly at the line, and the first of them is enough to lift the tallest to it. The rest can move to the middle, which stays right. So one of the two places always works, and on the right it is the same.',
      use: 'Whenever a stretch is described by its smallest or largest value: let each value be this one, and see how far it can reach.',
      views: { heights: { type: 'row', bars: true, index: false, label: 'heights' }, before: { type: 'row', index: false, label: 'before: tallest up to here' }, behind: { type: 'row', index: false, label: 'behind: tallest from here to the end' } },
      *steps({ heights }) {
        const n = heights.length, before = beforeOf(heights), behind = behindOf(heights)
        yield { at: 'tallest', say: 'For each house, write down the tallest from the beginning up to it, and from it to the end.', heights: { cells: heights }, before: { cells: before, tone: { now: range(0, n) } }, behind: { cells: behind, tone: { now: range(0, n) } } }
        yield { at: 'lower', say: 'Find the nearest lower house on both sides of each house. The middle picture ends there at the latest.', before: { cells: before, tone: {} }, behind: { cells: behind, tone: {} } }
        for (let i = 0; i < n; i++) {
          const line = heights[i], L = range(0, i).reverse().find((j) => heights[j] < line) ?? -1, R = range(i + 1, n).find((j) => heights[j] < line) ?? n
          const a = L < 0 || before[L] !== line ? L + 1 : L, b = R === n || behind[R] !== line ? R - 1 : R
          const leftOk = a < i && before[a] === line, rightOk = b > i && behind[b] === line
          const side = (ok, edge, top, next, name) => ok ? `${name} picture fits` : edge ? `there is no house for the ${name.toLowerCase()} picture` : top > line ? `the ${name.toLowerCase()} picture is too high with ${top}` : `the ${name.toLowerCase()} picture does not reach the line`
          const why = !leftOk ? side(false, i === 0, L < 0 ? before[0] : before[L], null, 'Left') : side(false, i === n - 1, R === n ? behind[n - 1] : behind[R], null, 'Right')
          yield {
            at: ['ask', ...(a !== L ? ['left'] : []), ...(b !== R ? ['right'] : []), ...(leftOk && rightOk ? ['found'] : [])],
            say: leftOk && rightOk
              ? `House ${i + 1} with ${line}: ${a !== L ? `house ${a + 1} lifts the left picture to the line` : `the left picture up to house ${a + 1} is at the line`}, and the right one fits from house ${b + 1} on.`
              : `House ${i + 1} as the lowest in the middle puts the line at ${line}. But ${why}.`,
            vars: { line },
            heights: { cells: heights, tone: { now: range(Math.max(a + 1, L + 1), Math.min(b, R)).includes(i) ? range(a + 1, b) : [i], ...(leftOk && rightOk ? { pair: [...range(0, a + 1), ...range(b, n)] } : { bad: [L, R].filter((j) => j >= 0 && j < n) }) }, span: lineAt(line, n) },
            before: { cells: before, tone: leftOk ? { good: [a] } : { bad: L >= 0 ? [L] : a < i ? [a] : [] } },
            behind: { cells: behind, tone: rightOk ? { good: [b] } : { bad: R < n ? [R] : b > i ? [b] : [] } },
          }
          if (leftOk && rightOk) return [a + 1, b - a - 1, n - b]
        }
        yield { at: 'none', say: 'No house can be the lowest in the middle. So there is no way to cut.', vars: {}, heights: { cells: heights, tone: {}, span: {} }, before: { cells: before, tone: {} }, behind: { cells: behind, tone: {} } }
        return []
      },
      code: {
        python: `
def cut_the_photo(heights):
    n = len(heights)                                      #@ tallest
    before, behind = heights[:], heights[:]               #@ tallest
    for i in range(1, n):                                 #@ tallest
        before[i] = max(before[i], before[i - 1])         #@ tallest
    for i in range(n - 2, -1, -1):                        #@ tallest
        behind[i] = max(behind[i], behind[i + 1])         #@ tallest
    left, right = [-1] * n, [n] * n                       #@ lower
    for i in range(n):                                    #@ lower
        j = i - 1                                         #@ lower
        while j >= 0 and heights[j] >= heights[i]:        #@ lower
            j = left[j]                                   #@ lower
        left[i] = j                                       #@ lower
    for i in range(n - 1, -1, -1):                        #@ lower
        j = i + 1                                         #@ lower
        while j < n and heights[j] >= heights[i]:         #@ lower
            j = right[j]                                  #@ lower
        right[i] = j                                      #@ lower
    for i in range(n):
        line, a, b = heights[i], left[i], right[i]        #@ ask
        if a < 0 or before[a] != line:                    #@ ask
            a += 1                                        #@ left
        if b == n or behind[b] != line:                   #@ ask
            b -= 1                                        #@ right
        if a < i < b and before[a] == line == behind[b]:  #@ ask
            return [a + 1, b - a - 1, n - b]              #@ found
    return []                                             #@ none
`,
        js: `
function cutThePhoto(heights) {
  const n = heights.length;                               //@ tallest
  const before = [...heights], behind = [...heights];     //@ tallest
  for (let i = 1; i < n; i++) before[i] = Math.max(before[i], before[i - 1]);  //@ tallest
  for (let i = n - 2; i >= 0; i--) behind[i] = Math.max(behind[i], behind[i + 1]);  //@ tallest
  const left = Array(n), right = Array(n);                //@ lower
  for (let i = 0; i < n; i++) {                           //@ lower
    let j = i - 1;                                        //@ lower
    while (j >= 0 && heights[j] >= heights[i]) j = left[j];  //@ lower
    left[i] = j;                                          //@ lower
  }
  for (let i = n - 1; i >= 0; i--) {                      //@ lower
    let j = i + 1;                                        //@ lower
    while (j < n && heights[j] >= heights[i]) j = right[j];  //@ lower
    right[i] = j;                                         //@ lower
  }
  for (let i = 0; i < n; i++) {
    const line = heights[i];                              //@ ask
    let a = left[i], b = right[i];                        //@ ask
    if (a < 0 || before[a] !== line) {                    //@ ask
      a++;                                                //@ left
    }
    if (b === n || behind[b] !== line) {                  //@ ask
      b--;                                                //@ right
    }
    if (a < i && i < b && before[a] === line && behind[b] === line) {  //@ ask
      return [a + 1, b - a - 1, n - b];                   //@ found
    }
  }
  return [];                                              //@ none
}
`,
        java: `
class Solution {
  static int[] cutThePhoto(int[] heights) {
    int n = heights.length;                               //@ tallest
    int[] before = heights.clone(), behind = heights.clone();  //@ tallest
    for (int i = 1; i < n; i++) before[i] = Math.max(before[i], before[i - 1]);  //@ tallest
    for (int i = n - 2; i >= 0; i--) behind[i] = Math.max(behind[i], behind[i + 1]);  //@ tallest
    int[] left = new int[n], right = new int[n];          //@ lower
    for (int i = 0; i < n; i++) {                         //@ lower
      int j = i - 1;                                      //@ lower
      while (j >= 0 && heights[j] >= heights[i]) j = left[j];  //@ lower
      left[i] = j;                                        //@ lower
    }
    for (int i = n - 1; i >= 0; i--) {                    //@ lower
      int j = i + 1;                                      //@ lower
      while (j < n && heights[j] >= heights[i]) j = right[j];  //@ lower
      right[i] = j;                                       //@ lower
    }
    for (int i = 0; i < n; i++) {
      int line = heights[i], a = left[i], b = right[i];   //@ ask
      if (a < 0 || before[a] != line) {                   //@ ask
        a++;                                              //@ left
      }
      if (b == n || behind[b] != line) {                  //@ ask
        b--;                                              //@ right
      }
      if (a < i && i < b && before[a] == line && behind[b] == line) {  //@ ask
        return new int[] {a + 1, b - a - 1, n - b};       //@ found
      }
    }
    return new int[0];                                    //@ none
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> cutThePhoto(const vector<int>& heights) {
  int n = heights.size();                                 //@ tallest
  vector<int> before = heights, behind = heights;         //@ tallest
  for (int i = 1; i < n; i++) before[i] = max(before[i], before[i - 1]);  //@ tallest
  for (int i = n - 2; i >= 0; i--) behind[i] = max(behind[i], behind[i + 1]);  //@ tallest
  vector<int> left(n), right(n);                          //@ lower
  for (int i = 0; i < n; i++) {                           //@ lower
    int j = i - 1;                                        //@ lower
    while (j >= 0 && heights[j] >= heights[i]) j = left[j];  //@ lower
    left[i] = j;                                          //@ lower
  }
  for (int i = n - 1; i >= 0; i--) {                      //@ lower
    int j = i + 1;                                        //@ lower
    while (j < n && heights[j] >= heights[i]) j = right[j];  //@ lower
    right[i] = j;                                         //@ lower
  }
  for (int i = 0; i < n; i++) {
    int line = heights[i], a = left[i], b = right[i];     //@ ask
    if (a < 0 || before[a] != line) {                     //@ ask
      a++;                                                //@ left
    }
    if (b == n || behind[b] != line) {                    //@ ask
      b--;                                                //@ right
    }
    if (a < i && i < b && before[a] == line && behind[b] == line) {  //@ ask
      return {a + 1, b - a - 1, n - b};                   //@ found
    }
  }
  return {};                                              //@ none
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes only the widest middle picture',
      js: `
function cutThePhoto(heights) {
  const n = heights.length, before = [...heights], behind = [...heights];
  for (let i = 1; i < n; i++) before[i] = Math.max(before[i], before[i - 1]);
  for (let i = n - 2; i >= 0; i--) behind[i] = Math.max(behind[i], behind[i + 1]);
  const left = Array(n), right = Array(n);
  for (let i = 0; i < n; i++) {
    let j = i - 1;
    while (j >= 0 && heights[j] >= heights[i]) j = left[j];
    left[i] = j;
  }
  for (let i = n - 1; i >= 0; i--) {
    let j = i + 1;
    while (j < n && heights[j] >= heights[i]) j = right[j];
    right[i] = j;
  }
  for (let i = 0; i < n; i++) {
    const a = left[i], b = right[i];
    if (a >= 0 && b < n && before[a] === heights[i] && behind[b] === heights[i]) return [a + 1, b - a - 1, n - b];
  }
  return [];
}
`,
    },
    {
      name: 'Takes the first second cut that is low enough on the right',
      js: `
function cutThePhoto(heights) {
  const n = heights.length, behind = [...heights];
  for (let i = n - 2; i >= 0; i--) behind[i] = Math.max(behind[i], behind[i + 1]);
  let line = 0;
  for (let a = 1; a < n - 1; a++) {
    line = Math.max(line, heights[a - 1]);
    let low = a + 1, high = n;
    while (low < high) {
      const b = (low + high) >> 1;
      if (behind[b] > line) low = b + 1;
      else high = b;
    }
    if (low < n && behind[low] === line && heights.slice(a, low).reduce((m, x) => Math.min(m, x), Infinity) === line) return [a, low - a, n - low];
  }
  return [];
}
`,
    },
    {
      name: 'Moves both cuts inwards from the ends',
      js: `
function cutThePhoto(heights) {
  const n = heights.length;
  let a = 1, b = n - 1, left = heights[0], right = heights[n - 1];
  while (a < b) {
    if (left === right) {
      if (heights.slice(a, b).reduce((m, x) => Math.min(m, x), Infinity) === left) return [a, b - a, n - b];
      left = Math.max(left, heights[a++]);
      right = Math.max(right, heights[--b]);
    } else if (left < right) left = Math.max(left, heights[a++]);
    else right = Math.max(right, heights[--b]);
  }
  return [];
}
`,
    },
    {
      name: 'Cuts only right behind a new tallest house',
      js: `
function cutThePhoto(heights) {
  const n = heights.length, behind = [...heights];
  for (let i = n - 2; i >= 0; i--) behind[i] = Math.max(behind[i], behind[i + 1]);
  let line = 0;
  for (let a = 1; a < n - 1; a++) {
    if (heights[a - 1] <= line) continue;
    line = heights[a - 1];
    let low = heights[a];
    for (let b = a + 1; b < n; b++) {
      low = Math.min(low, heights[b - 1]);
      if (low === line && behind[b] === line) return [a, b - a, n - b];
    }
  }
  return [];
}
`,
    },
    {
      name: 'Lets a picture stay empty',
      js: `
function cutThePhoto(heights) {
  const n = heights.length, behind = [...heights, 0];
  for (let i = n - 2; i >= 0; i--) behind[i] = Math.max(behind[i], behind[i + 1]);
  let line = 0;
  for (let a = 1; a < n; a++) {
    line = Math.max(line, heights[a - 1]);
    let low = heights[a];
    for (let b = a + 1; b <= n; b++) {
      low = Math.min(low, heights[b - 1]);
      if (low === line && (b === n || behind[b] === line)) return [a, b - a, n - b];
    }
  }
  return [];
}
`,
    },
    {
      name: 'Takes any height that is there three times',
      js: `
function cutThePhoto(heights) {
  const n = heights.length, places = new Map();
  for (let i = 0; i < n; i++) places.set(heights[i], [...(places.get(heights[i]) ?? []), i]);
  for (const list of places.values()) {
    if (list.length >= 3) return [list[0] + 1, list[list.length - 1] - list[0] - 1, n - list[list.length - 1]];
  }
  return [];
}
`,
    },
  ],
  mistakes: [
    { title: 'Giving the middle everything it can take', text: 'The middle picture may reach up to the next lower house on both sides. But if it does, the tallest house of a neighbour can end below the line. Then a house exactly at the line has to move over to it.', wrong: 'Takes only the widest middle picture', shows: { heights: [8, 8, 8] } },
    { title: 'Stopping as soon as the right picture fits', text: 'The first second cut that makes the right picture low enough gives the shortest middle. Its lowest house can still be above the line. Further right there may be a house that comes down to it.', wrong: 'Takes the first second cut that is low enough on the right', shows: { heights: [4, 7, 4, 2, 4, 3] } },
    { title: 'Moving both cuts at once', text: 'When the lowest house in the middle is too low, it has to leave the middle on one side only. Who moves both cuts a house inwards skips the ways in which just one of them moves.', wrong: 'Moves both cuts inwards from the ends', shows: { heights: [5, 9, 5, 3, 5] } },
    { title: 'Cutting at three equal heights', text: 'It is true that the height of the line occurs at least three times. But that is not enough: a lower house may stand between them, or a higher one outside.', wrong: 'Takes any height that is there three times', shows: { heights: [4, 4, 1, 6, 4] } },
  ],
  questions: [
    { q: 'Why may I halve although the houses are not sorted?', a: 'Halving does not need a sorted list, only a question whose answer changes once from left to right. “Is the right picture still too high?” is yes up to some cut and no behind it. The same goes for the other three questions.' },
    { q: 'What is the table of the lowest values called?', a: 'A sparse table. Row k holds the smallest value of every 2^k neighbours. It answers for any range with two numbers, but it has to be built anew when a value changes.' },
    { q: 'Why may the two blocks of the table overlap?', a: 'Because the smallest value stays the same when a value is looked at twice. With sums this would be wrong, there you need blocks that do not overlap.' },
    { q: 'Can a street have several lines that fit?', a: 'Yes. For the houses 2 2 4 4 4 2 you can cut 1 4 1 with the line at 2, and 3 1 2 with the line at 4. That is why any right answer is accepted.' },
    { q: 'How does the search for the next lower house stay so quick?', a: 'If the neighbour is not lower, go straight to the next lower house of this neighbour, which is known already. Everything in between is at least as high as the neighbour, so nothing lower is skipped.' },
  ],
  related: ['smallest-value-in-a-fixed-range', 'find-a-peak', 'sum-of-all-stretch-minimums', 'ways-to-cut-a-list-into-three-growing-parts', 'most-balanced-cuts-after-changing-one-value'],
}
