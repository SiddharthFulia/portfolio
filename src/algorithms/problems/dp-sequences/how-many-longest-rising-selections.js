const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const ways = (n) => (n === 1 ? '1 way' : `${n} ways`)
const photos = (n) => (n === 1 ? '1 photo' : `${n} photos`)
const total = (xs) => (xs.length > 1 ? `${xs.join(' + ')} = ${xs.reduce((s, x) => s + x, 0)}` : `${xs[0]}`)

export default {
  rank: 336,
  title: 'How many longest rising selections',
  also: ['number of longest increasing subsequences', 'count longest increasing subsequences'],
  level: 'medium',
  tags: ['dynamic programming', 'counting', 'binary search', 'remainders'],
  topics: ['dp-lis'],
  about: 'Choose photos so that each tower is taller than the one before, as many as you can. In how many ways can that be done?',

  task: [
    'On a walk you took one photo of each tower you came past. `towers` holds their heights in the order of the photos. You want a strip of photos in which each tower is taller than the one before it. You may leave photos out, but not change their order.',
    'The strip should be as long as possible. Return how many different strips of this greatest length there are. Two strips are different if they use different photos, even if the heights are the same. The count can get huge, so return its remainder after dividing by 1,000,000,007.',
  ],
  call: {
    name: 'countLongest',
    takes: { towers: { type: 'int[]', label: 'Heights of the towers', min: 0, max: 1000000, least: 1, upTo: 5000, most: 7 } },
    gives: 'int',
  },
  examples: [
    { in: { towers: [3, 1, 4, 2, 6, 5, 1] }, out: 6, why: 'The greatest length is 3. First 3, 4 or 1, 4 or 1, 2, and then either 6 or 5.' },
    { in: { towers: [5, 4, 2] }, out: 3, why: 'No tower is taller than an earlier one, so a strip has one photo. There are three to choose from.' },
    { in: { towers: [2, 2, 7, 7] }, out: 4, why: 'The heights are always 2, 7. But each of the two can be taken from two photos, and 2 · 2 = 4.' },
  ],
  limits: [
    { is: '1 to 5,000 photos', so: 'Comparing each tower with all earlier ones takes 12.5 million steps. Going through all strips is hopeless.' },
    { is: 'The count is given as a remainder', so: 'With 5,000 photos it can have over 700 digits. Take the remainder after each sum.', met: ({ towers }) => towers.length > 1000 },
  ],
  hints: [
    'How would you find the greatest length alone? For each photo, ask how long a strip can be at most that ends with it.',
    'Now ask a second question for each photo: in how many ways is this length reached? From which earlier photos do these ways come?',
    'Only the shorter towers with the greatest length pass their ways on, all of them together. In the end several photos can close a longest strip.',
  ],
  asks: {
    views: { towers: { type: 'row', label: 'towers: heights, in the order of the photos' } },
    *steps({ towers }) {
      const draw = (say, tone = {}) => ({ say, towers: { cells: towers, tone } })
      yield draw('Seven photos of towers. The number is the height, the small one above it says which photo it is.')
      yield draw('1, 2, 5 is a strip: each tower is taller than the one before. Photos may be left out.', { pair: [1, 3, 5] })
      yield draw('4, 2 is none. The order of the photos stays, and 2 is not taller than 4.', { bad: [2, 3] })
      yield draw('3, 4, 6 has three photos too, and no strip has more than three.', { good: [0, 2, 4] })
      yield draw('1, 4, 6 is another one. How many strips with three photos are there?', { good: [1, 2, 4] })
      yield draw('The beginning can be 3, 4 or 1, 4 or 1, 2, and the end 6 or 5. Return this number: 3 · 2 = 6.', { pair: [0, 1, 2, 3], good: [4, 5] })
    },
  },
  cases: [
    { name: 'One photo', in: { towers: [9] } },
    { name: 'All equally tall', in: { towers: [4, 4, 4, 4] } },
    { name: 'Taller each time', in: { towers: [1, 3, 5, 7, 9] } },
    { name: 'The last tower ends no longest strip', in: { towers: [2, 5, 6, 1] } },
    { name: 'A long strip and many short ones', in: { towers: [8, 7, 1, 2, 3, 6] } },
    { name: 'Two ends with the same length', in: { towers: [1, 5, 3, 4, 7, 6] } },
    { name: 'A shorter way to the same tower', in: { towers: [5, 1, 2, 6] } },
    { name: 'Equal towers in the middle', in: { towers: [1, 3, 3, 3, 8] } },
    { name: 'The same height, alone and second', in: { towers: [2, 1, 2] } },
    { name: 'Ten pairs, 1,024 strips', in: { towers: range(0, 10).flatMap((k) => [2 * k + 1, 2 * k]) } },
    { name: 'Lowest and highest, twice the highest', in: { towers: [0, 1000000, 1000000] } },
  ],
  large: [500, 5000],
  random(r, n = null) {
    if (!n) return { towers: r.ints(r.int(1, 7), 0, r.pick([3, 6, 9])) }
    return { towers: range(0, n).map((i) => Math.min(1000000, i * 10 + r.int(0, 300))) }
  },
  worst: (n) => ({ towers: range(0, n).map((i) => (i ^ 1) * 3) }),

  approaches: [
    {
      id: 'go-through-every-strip',
      name: 'Go through every strip',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'If the towers get taller all the time, every choice of photos is a strip: over a million million for 40 photos. The space is for the strip in hand.',
      idea: [
        'Begin a strip with any photo. Then try each later photo of a taller tower as the next one, and go on from there in the same way.',
        'For each strip look at its length. If it is longer than all before, the count begins again with 1. If it is just as long as the longest, count one more.',
      ],
      right: 'Each strip has one first photo, one second photo and so on, so there is exactly one way to it, and it is met once. None is missed, because every later and taller tower is tried. Strips that fall behind in length are not counted, and a longer one wipes out the old count.',
      use: 'To check a faster solution with few photos, or if you want to see the strips themselves.',
      views: { towers: { type: 'row', label: 'towers' } },
      *steps({ towers }) {
        const n = towers.length, visits = Array(n).fill(0)
        let longest = 0, count = 0, met = 0
        const draw = (at, say, tone = {}) => ({ at, say, vars: { longest, count }, towers: { cells: towers, tone } })
        yield draw('begin', '`longest` is the greatest length so far, `count` says how many strips have it. Begin with photo 0 and add taller towers as long as there are any.')
        function* grow(strip) {
          for (let i = strip.length ? strip.at(-1) + 1 : 0; i < n; i++) {
            if (strip.length && towers[i] <= towers[strip.at(-1)]) continue
            const next = [...strip, i], size = next.length, better = size > longest, same = size === longest
            met++
            visits[i]++
            if (better) [longest, count] = [size, 1]
            else if (same) count++
            yield draw(['next', better ? 'longer' : same ? 'same' : 'look'], `${next.map((k) => towers[k]).join(', ')}: ${photos(size)}. ${better ? 'Longer than all before, so the count begins again with 1.' : same ? `As long as the longest, so now there are ${count}.` : `Shorter than ${longest}, so it does not count.`}`, { [better || same ? 'good' : 'pair']: next, gone: range(0, i).filter((k) => !next.includes(k)) })
            yield* grow(next)
          }
        }
        yield* grow([])
        const most = visits.indexOf(Math.max(...visits))
        yield draw('end', `${count === 1 ? 'There is 1 longest strip' : `There are ${count} longest strips`} with ${photos(longest)}. ${met} strips were met${visits[most] > 2 ? `, and photo ${most} was reached ${visits[most]} times. What follows it was tried anew each time` : ''}.`)
        return count % 1000000007
      },
      code: {
        python: `
def count_longest(towers):
    longest = count = 0                              #@ begin

    def grow(last, size):
        nonlocal longest, count
        for i in range(last + 1, len(towers)):       #@ next
            if last >= 0 and towers[i] <= towers[last]:   #@ next
                continue
            if size + 1 > longest:                   #@ look
                longest, count = size + 1, 1         #@ longer
            elif size + 1 == longest:                #@ look
                count += 1                           #@ same
            grow(i, size + 1)

    grow(-1, 0)
    return count % 1_000_000_007                     #@ end
`,
        js: `
function countLongest(towers) {
  let longest = 0, count = 0;                        //@ begin

  function grow(last, size) {
    for (let i = last + 1; i < towers.length; i++) { //@ next
      if (last >= 0 && towers[i] <= towers[last]) continue;   //@ next
      if (size + 1 > longest) {                      //@ look
        longest = size + 1;                          //@ longer
        count = 1;                                   //@ longer
      } else if (size + 1 === longest) {             //@ look
        count++;                                     //@ same
      }
      grow(i, size + 1);
    }
  }

  grow(-1, 0);
  return count % 1000000007;                         //@ end
}
`,
        java: `
class Solution {
  static int longest, count;

  static int countLongest(int[] towers) {
    longest = 0;                                     //@ begin
    count = 0;                                       //@ begin
    grow(towers, -1, 0);
    return count % 1000000007;                       //@ end
  }

  static void grow(int[] towers, int last, int size) {
    for (int i = last + 1; i < towers.length; i++) { //@ next
      if (last >= 0 && towers[i] <= towers[last]) continue;   //@ next
      if (size + 1 > longest) {                      //@ look
        longest = size + 1;                          //@ longer
        count = 1;                                   //@ longer
      } else if (size + 1 == longest) {              //@ look
        count++;                                     //@ same
      }
      grow(towers, i, size + 1);
    }
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

void grow(const vector<int>& towers, int last, int size, int& longest, int& count) {
  for (int i = last + 1; i < (int)towers.size(); i++) {   //@ next
    if (last >= 0 && towers[i] <= towers[last]) continue; //@ next
    if (size + 1 > longest) {                        //@ look
      longest = size + 1;                            //@ longer
      count = 1;                                     //@ longer
    } else if (size + 1 == longest) {                //@ look
      count++;                                       //@ same
    }
    grow(towers, i, size + 1, longest, count);
  }
}

int countLongest(const vector<int>& towers) {
  int longest = 0, count = 0;                        //@ begin
  grow(towers, -1, 0, longest, count);
  return count % 1000000007;                         //@ end
}
`,
      },
    },
    {
      id: 'length-and-ways',
      name: 'A length and a count for each photo',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each photo is compared with all earlier ones, n · (n - 1) / 2 comparisons. Two numbers are kept for each photo.',
      idea: [
        'Write two numbers under each photo. `length[i]` says how many photos the longest strip has that ends with photo i. `ways[i]` says in how many ways this length can be reached.',
        'Before photo i stands an earlier photo of a shorter tower. Among these look for the greatest length. All photos with this length pass on their ways, so add them up. If there is no shorter tower before it, the strip begins here: length 1 and 1 way.',
      ],
      right: 'Take the last photo off a longest strip that ends with i. What is left is a longest strip that ends with the photo before, otherwise it could be exchanged for a longer one. So the ways to i are all ways to these photos, each with i added. Strips with different second to last photos are different, so nothing is counted twice.',
      use: 'The one to begin with. It is short, and up to some ten thousand photos it is quick enough.',
      views: { table: { type: 'grid', label: 'a length and a count for each photo' } },
      *steps({ towers }) {
        const n = towers.length, length = towers.map(() => ''), count = towers.map(() => '')
        const draw = (at, say, vars, tone = {}) => ({ at, say, vars, table: { rows: [towers, length, count], top: range(0, n), left: ['height', 'length', 'ways'], tone } })
        yield draw('begin', 'For each photo: how long is the longest strip that ends with it, and in how many ways is that reached? Fill in both numbers from left to right.', {})
        for (let i = 0; i < n; i++) {
          const lower = range(0, i).filter((j) => towers[j] < towers[i]), size = Math.max(0, ...lower.map((j) => length[j])), from = lower.filter((j) => length[j] === size)
          length[i] = size + 1
          count[i] = lower.length ? from.reduce((s, j) => (s + count[j]) % 1000000007, 0) : 1
          const say = !lower.length ? `Photo ${i} shows a tower of ${towers[i]}. ${i ? 'No tower before it is shorter' : 'Nothing comes before it'}, so the strip begins here: length 1, 1 way.` : `Photo ${i}: ${lower.length > 1 ? `the towers ${spoken(lower.map((j) => towers[j]))} are` : `only the tower of ${towers[lower[0]]} is`} shorter than ${towers[i]}. ${from.length === lower.length ? '' : `The greatest length among them is ${size}, at photo ${spoken(from)}. `}So length ${size + 1}, in ${from.length > 1 ? `${total(from.map((j) => count[j]))} ways` : ways(count[i])}.`
          yield draw(lower.length ? ['look', 'longer', 'same'] : 'begin', say, { i, 'length[i]': size + 1, 'ways[i]': count[i] }, { now: [[0, i]], pair: lower.map((j) => [0, j]), kept: from.flatMap((j) => [[1, j], [2, j]]), good: [[1, i], [2, i]] })
        }
        const longest = Math.max(...length), ends = range(0, n).filter((i) => length[i] === longest), answer = ends.reduce((s, i) => (s + count[i]) % 1000000007, 0)
        yield draw('end', `The greatest length is ${longest}. ${ends.length > 1 ? `Several photos can close such a strip, so add up their ways: ${total(ends.map((i) => count[i]))}` : `Only photo ${ends[0]} closes such a strip, in ${ways(answer)}`}.`, { longest, answer }, { good: ends.flatMap((i) => [[1, i], [2, i]]) })
        return answer
      },
      code: {
        python: `
def count_longest(towers):
    length, ways = [], []
    for i in range(len(towers)):
        size, count = 0, 1                           #@ begin
        for j in range(i):                           #@ look
            if towers[j] < towers[i]:                #@ look
                if length[j] > size:                 #@ longer
                    size, count = length[j], ways[j] #@ longer
                elif length[j] == size:              #@ same
                    count += ways[j]                 #@ same
        length.append(size + 1)
        ways.append(count % 1_000_000_007)
    longest = max(length)                            #@ end
    return sum(w for l, w in zip(length, ways) if l == longest) % 1_000_000_007   #@ end
`,
        js: `
function countLongest(towers) {
  const n = towers.length, length = [], ways = [];
  for (let i = 0; i < n; i++) {
    let size = 0, count = 1;                         //@ begin
    for (let j = 0; j < i; j++) {                    //@ look
      if (towers[j] >= towers[i]) continue;          //@ look
      if (length[j] > size) {                        //@ longer
        size = length[j];                            //@ longer
        count = ways[j];                             //@ longer
      } else if (length[j] === size) {               //@ same
        count = (count + ways[j]) % 1000000007;      //@ same
      }
    }
    length.push(size + 1);
    ways.push(count);
  }
  const longest = Math.max(...length);               //@ end
  let answer = 0;                                    //@ end
  for (let i = 0; i < n; i++) if (length[i] === longest) answer += ways[i];   //@ end
  return answer % 1000000007;                        //@ end
}
`,
        java: `
class Solution {
  static int countLongest(int[] towers) {
    int n = towers.length, longest = 0;
    int[] length = new int[n], ways = new int[n];
    for (int i = 0; i < n; i++) {
      int size = 0, count = 1;                       //@ begin
      for (int j = 0; j < i; j++) {                  //@ look
        if (towers[j] >= towers[i]) continue;        //@ look
        if (length[j] > size) {                      //@ longer
          size = length[j];                          //@ longer
          count = ways[j];                           //@ longer
        } else if (length[j] == size) {              //@ same
          count = (count + ways[j]) % 1000000007;    //@ same
        }
      }
      length[i] = size + 1;
      ways[i] = count;
      longest = Math.max(longest, length[i]);        //@ end
    }
    long answer = 0;                                 //@ end
    for (int i = 0; i < n; i++) if (length[i] == longest) answer += ways[i];   //@ end
    return (int) (answer % 1000000007);              //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int countLongest(const vector<int>& towers) {
  int n = towers.size(), longest = 0;
  vector<int> length(n), ways(n);
  for (int i = 0; i < n; i++) {
    int size = 0, count = 1;                         //@ begin
    for (int j = 0; j < i; j++) {                    //@ look
      if (towers[j] >= towers[i]) continue;          //@ look
      if (length[j] > size) {                        //@ longer
        size = length[j];                            //@ longer
        count = ways[j];                             //@ longer
      } else if (length[j] == size) {                //@ same
        count = (count + ways[j]) % 1000000007;      //@ same
      }
    }
    length[i] = size + 1;
    ways[i] = count;
    longest = max(longest, length[i]);               //@ end
  }
  long long answer = 0;                              //@ end
  for (int i = 0; i < n; i++) if (length[i] == longest) answer += ways[i];   //@ end
  return answer % 1000000007;                        //@ end
}
`,
      },
    },
    {
      id: 'one-row-for-each-length',
      name: 'Sort the photos into rows by length',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Two binary searches for each photo. The rows together hold each photo once, with a running sum.',
      idea: [
        'Put each photo into a row: row 1 for those that end a longest strip of one photo, row 2 for two, and so on. Within a row the towers never get taller from left to right. So the last one of each row is its shortest.',
        'A new tower goes into the first row whose last tower is not shorter than it. Its ways come from the row above, from all towers there that are shorter. These stand together at the right end. With running sums, one subtraction adds them all up.',
      ],
      right: 'If a taller tower came later into the same row, it could follow the earlier one, and its strip would be longer. So a row never rises, and the shorter ones in it are the last ones. The last towers of the rows get taller from row to row, for each of them stands on a shorter one in the row above. Both orders allow a binary search.',
      use: 'When there are many photos: 200,000 are done in the time the table needs for a few thousand.',
      views: { rows: { type: 'grid', label: 'towers, one row for each length' }, sums: { type: 'grid', label: 'ways, added up from the left' } },
      *steps({ towers }) {
        const heights = [], sums = [], mod = 1000000007
        const draw = (at, say, vars, tone = {}, look = {}) => {
          const wide = Math.max(1, ...heights.map((h) => h.length)), lines = Math.max(1, heights.length)
          const fill = (rows, from) => range(0, lines).map((r) => range(0, wide + from).map((c) => rows[r]?.[c] ?? ''))
          const left = range(0, lines).map((r) => `row ${r + 1}`)
          return { at, say, vars, rows: { rows: fill(heights, 0), left, tone }, sums: { rows: fill(sums, 1), left, tone: look } }
        }
        yield draw('begin', 'The row of a photo says how long the longest strip is that ends with it. Below, the ways of each row are added up from the left, beginning with 0.', {})
        for (const [i, x] of towers.entries()) {
          const found = heights.findIndex((h) => h.at(-1) >= x), row = found < 0 ? heights.length : found, above = heights[row - 1]
          let count = 1, a = 0
          if (row) {
            a = above.findIndex((h) => h < x)
            count = (sums[row - 1].at(-1) - sums[row - 1][a] + mod) % mod
          }
          if (row === heights.length) { heights.push([]); sums.push([0]) }
          heights[row].push(x)
          sums[row].push((sums[row].at(-1) + count) % mod)
          const place = heights[row].length - 1, last = heights[row][place - 1]
          const why = found < 0 ? (row ? `The last towers of all rows are shorter than ${x}, so it opens row ${row + 1}.` : 'The first photo opens row 1.') : `${row ? `Row ${row} ends with the shorter ${above.at(-1)}, but row ${row + 1}` : 'Row 1 already'} ends with ${last}, which is not shorter. So ${x} goes there.`
          const from = row ? ` Shorter in row ${row}: ${spoken(above.slice(a))}, with ${sums[row - 1].at(-1)} - ${sums[row - 1][a]} = ${ways(count)}.` : ' Nothing can stand before it: 1 way.'
          yield draw([...(row ? ['row', 'shorter', 'add'] : ['row']), ...(found < 0 ? ['open'] : []), 'write'], `Photo ${i}, height ${x}. ${why}${from}`, { x, ways: count }, { good: [[row, place]], pair: row ? range(a, above.length).map((c) => [row - 1, c]) : [], now: found < 0 ? [] : [[row, place - 1]] }, { good: [[row, place + 1]], pair: row ? [[row - 1, a], [row - 1, sums[row - 1].length - 1]] : [] })
        }
        const r = heights.length - 1, answer = sums[r].at(-1)
        yield draw('end', `The last row holds the photos that close a longest strip, with ${photos(r + 1)} each. Its running sum ends with ${answer}, the number of strips.`, { answer }, { good: heights[r].map((_, c) => [r, c]) }, { good: [[r, sums[r].length - 1]] })
        return answer
      },
      code: {
        python: `
def count_longest(towers):
    M = 1_000_000_007
    heights, sums = [], []                           #@ begin
    for x in towers:
        low, high = 0, len(heights)                  #@ row
        while low < high:                            #@ row
            mid = (low + high) // 2                  #@ row
            if heights[mid][-1] >= x:                #@ row
                high = mid                           #@ row
            else:                                    #@ row
                low = mid + 1                        #@ row
        row, count = low, 1
        if row > 0:
            above, a, b = heights[row - 1], 0, len(heights[row - 1])   #@ shorter
            while a < b:                             #@ shorter
                mid = (a + b) // 2                   #@ shorter
                if above[mid] < x:                   #@ shorter
                    b = mid                          #@ shorter
                else:                                #@ shorter
                    a = mid + 1                      #@ shorter
            count = sums[row - 1][-1] - sums[row - 1][a]   #@ add
        if row == len(heights):                      #@ write
            heights.append([])                       #@ open
            sums.append([0])                         #@ open
        heights[row].append(x)                       #@ write
        sums[row].append((sums[row][-1] + count) % M)   #@ write
    return sums[-1][-1]                              #@ end
`,
        js: `
function countLongest(towers) {
  const M = 1000000007, heights = [], sums = [];     //@ begin
  for (const x of towers) {
    let low = 0, high = heights.length;              //@ row
    while (low < high) {                             //@ row
      const mid = (low + high) >> 1;                 //@ row
      if (heights[mid].at(-1) >= x) high = mid;      //@ row
      else low = mid + 1;                            //@ row
    }
    const row = low;
    let count = 1;
    if (row > 0) {
      const above = heights[row - 1], sum = sums[row - 1];
      let a = 0, b = above.length;                   //@ shorter
      while (a < b) {                                //@ shorter
        const mid = (a + b) >> 1;                    //@ shorter
        if (above[mid] < x) b = mid;                 //@ shorter
        else a = mid + 1;                            //@ shorter
      }
      count = (sum[above.length] - sum[a] + M) % M;  //@ add
    }
    if (row === heights.length) {                    //@ write
      heights.push([]);                              //@ open
      sums.push([0]);                                //@ open
    }
    heights[row].push(x);                            //@ write
    sums[row].push((sums[row].at(-1) + count) % M);  //@ write
  }
  return sums.at(-1).at(-1);                         //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static int last(List<Integer> list) {
    return list.get(list.size() - 1);
  }

  static int countLongest(int[] towers) {
    final int M = 1000000007;
    List<List<Integer>> heights = new ArrayList<>(), sums = new ArrayList<>();   //@ begin
    for (int x : towers) {
      int low = 0, high = heights.size();            //@ row
      while (low < high) {                           //@ row
        int mid = (low + high) / 2;                  //@ row
        if (last(heights.get(mid)) >= x) high = mid; //@ row
        else low = mid + 1;                          //@ row
      }
      int row = low, count = 1;
      if (row > 0) {
        List<Integer> above = heights.get(row - 1), sum = sums.get(row - 1);
        int a = 0, b = above.size();                 //@ shorter
        while (a < b) {                              //@ shorter
          int mid = (a + b) / 2;                     //@ shorter
          if (above.get(mid) < x) b = mid;           //@ shorter
          else a = mid + 1;                          //@ shorter
        }
        count = (last(sum) - sum.get(a) + M) % M;    //@ add
      }
      if (row == heights.size()) {                   //@ write
        heights.add(new ArrayList<>());              //@ open
        sums.add(new ArrayList<>(List.of(0)));       //@ open
      }
      heights.get(row).add(x);                       //@ write
      sums.get(row).add((last(sums.get(row)) + count) % M);   //@ write
    }
    return last(sums.get(sums.size() - 1));          //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int countLongest(const vector<int>& towers) {
  const int M = 1000000007;
  vector<vector<int>> heights, sums;                 //@ begin
  for (int x : towers) {
    int low = 0, high = heights.size();              //@ row
    while (low < high) {                             //@ row
      int mid = (low + high) / 2;                    //@ row
      if (heights[mid].back() >= x) high = mid;      //@ row
      else low = mid + 1;                            //@ row
    }
    int row = low, count = 1;
    if (row > 0) {
      const vector<int>& above = heights[row - 1];
      int a = 0, b = above.size();                   //@ shorter
      while (a < b) {                                //@ shorter
        int mid = (a + b) / 2;                       //@ shorter
        if (above[mid] < x) b = mid;                 //@ shorter
        else a = mid + 1;                            //@ shorter
      }
      count = (sums[row - 1].back() - sums[row - 1][a] + M) % M;   //@ add
    }
    if (row == (int)heights.size()) {                //@ write
      heights.push_back({});                         //@ open
      sums.push_back({0});                           //@ open
    }
    heights[row].push_back(x);                       //@ write
    sums[row].push_back((sums[row].back() + count) % M);   //@ write
  }
  return sums.back().back();                         //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts only the photos that can close a longest strip',
      js: `
function countLongest(towers) {
  const length = [];
  for (let i = 0; i < towers.length; i++) {
    let size = 0;
    for (let j = 0; j < i; j++) if (towers[j] < towers[i]) size = Math.max(size, length[j]);
    length.push(size + 1);
  }
  const longest = Math.max(...length);
  return length.filter((l) => l === longest).length;
}
`,
    },
    {
      name: 'Keeps the old ways when a longer strip is found',
      js: `
function countLongest(towers) {
  const length = [], ways = [], M = 1000000007;
  for (let i = 0; i < towers.length; i++) {
    let size = 0, count = 0;
    for (let j = 0; j < i; j++) {
      if (towers[j] < towers[i] && length[j] >= size) { size = length[j]; count = (count + ways[j]) % M; }
    }
    length.push(size + 1);
    ways.push(count || 1);
  }
  const longest = Math.max(...length);
  return ways.reduce((s, w, i) => (length[i] === longest ? (s + w) % M : s), 0);
}
`,
    },
    {
      name: 'Returns the ways of the first photo with the greatest length',
      js: `
function countLongest(towers) {
  const length = [], ways = [], M = 1000000007;
  for (let i = 0; i < towers.length; i++) {
    let size = 0, count = 1;
    for (let j = 0; j < i; j++) {
      if (towers[j] >= towers[i]) continue;
      if (length[j] > size) { size = length[j]; count = ways[j]; } else if (length[j] === size) count = (count + ways[j]) % M;
    }
    length.push(size + 1);
    ways.push(count);
  }
  return ways[length.indexOf(Math.max(...length))];
}
`,
    },
    {
      name: 'Counts strips with the same heights only once',
      js: `
function countLongest(towers) {
  const length = [], ways = [], M = 1000000007;
  for (let i = 0; i < towers.length; i++) {
    let size = 0;
    for (let j = 0; j < i; j++) if (towers[j] < towers[i]) size = Math.max(size, length[j]);
    length.push(size + 1);
    const from = new Map();
    for (let j = 0; j < i; j++) if (towers[j] < towers[i] && length[j] === size) from.set(towers[j], ways[j]);
    ways.push(size ? [...from.values()].reduce((s, w) => (s + w) % M, 0) : 1);
  }
  const longest = Math.max(...length), ends = new Map();
  towers.forEach((t, i) => { if (length[i] === longest) ends.set(t, ways[i]); });
  return [...ends.values()].reduce((s, w) => (s + w) % M, 0);
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting ends instead of strips', text: 'Two photos can close a longest strip in the first example, but each of them is reached in three ways. Besides the length, every photo needs a count of its own.', wrong: 'Counts only the photos that can close a longest strip', shows: { towers: [3, 1, 4] } },
    { title: 'Not starting the count again', text: 'When an earlier photo with a greater length turns up, the ways found so far belong to shorter strips. They have to be replaced, not added to.', wrong: 'Keeps the old ways when a longer strip is found', shows: { towers: [5, 1, 2, 6] } },
    { title: 'Looking at one end only', text: 'The greatest length can be reached at several photos. Add up the ways of all of them.', wrong: 'Returns the ways of the first photo with the greatest length', shows: { towers: [1, 5, 3] } },
    { title: 'Mixing up photos and heights', text: 'Two photos of equally tall towers are two different photos. So 2, 7 can be found several times, and each time counts.', wrong: 'Counts strips with the same heights only once', shows: { towers: [2, 2, 7, 7] } },
    { title: 'Taking the remainder of the lengths too', text: 'Only the ways get so large. The lengths are compared with each other, and a remainder would spoil that. For the same reason, never compare two counts after taking remainders.' },
  ],
  questions: [
    { q: 'Why does the count begin with 1 and not with 0?', a: 'If no shorter tower came before, there is still one strip: the photo alone. Once an earlier photo is found, the 1 is replaced, because its length is at least 1 and so greater than the 0 the search began with.' },
    { q: 'How do I count the strips without the same heights twice?', a: 'Then for each height only the last photo before the new one may pass on its ways, and only the last photo of each height counts at the end. A map from height to ways does that.' },
    { q: 'Could a Fenwick tree do it as well?', a: 'Yes. Sort the heights and let each cell keep a pair, the greatest length and its ways. Two pairs are joined like this: the greater length wins, and with equal lengths the ways are added. That is n log n steps too.' },
    { q: 'May towers of equal height follow each other?', a: 'Not here. If they may, compare with <= in the table. In the rows, a new tower then goes into the first row whose last tower is taller than it, and equal ones in the row above count as well.' },
  ],
  related: ['longest-increasing-subsequence', 'largest-sum-of-a-rising-selection'],
}
