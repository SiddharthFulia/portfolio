const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const few = (xs) => (xs.length > 6 ? `${xs.slice(0, 5).join(', ')} and ${xs.length - 5} more` : listed(xs))
const foldersOf = (n) => (n === 1 ? '1 folder' : `${n} folders`)
const numbersOf = (folders) => [...new Set(folders)].sort((a, b) => a - b)
// For each number, from small to large, the places where it stands
const placesOf = (folders) => numbersOf(folders).map((x) => range(0, folders.length).filter((i) => folders[i] === x))
// The most folders that can stay when rows[low] is the smallest number among them
const blockFrom = (rows, low) => {
  let best = rows[low], kept
  const offer = (list) => { if (list.length > best.length) best = list }, next = rows[low + 1]
  if (!next) return best
  for (const place of rows[low]) offer([...rows[low].filter((p) => p <= place), ...next.filter((p) => p > place)])
  kept = rows[low].filter((p) => p < next[0])
  for (let v = low + 1; v < rows.length; v++) {
    kept = [...kept, ...rows[v]]
    offer(kept)
    const last = rows[v].at(-1), above = rows[v + 1] ?? []
    offer([...kept, ...above.filter((p) => p > last)])
    if (!above.length || above[0] < last) break
  }
  return best
}
const stayOf = (folders) => { const rows = placesOf(folders); return rows.map((_, low) => blockFrom(rows, low)).reduce((a, b) => (b.length > a.length ? b : a)) }

export default {
  rank: 7005,
  title: 'Fewest moves to either end',
  also: ['sort by moving elements to the beginning or the end', 'move to front or back sort', 'longest consecutive block that stays'],
  level: 'very hard',
  sections: ['dp-sequences', 'two-pointers'],
  parts: { sorting: 'swaps-and-flips' },
  tags: ['sorting', 'dynamic programming', 'coordinate compression', 'two pointers'],
  topics: ['sorting', 'dp-lis'],
  about: 'Take a folder off the shelf and push it back in at the left or the right end. Find the fewest moves that sort the whole shelf.',

  task: [
    'On a shelf stand folders side by side. `folders` holds their numbers from left to right, and several folders may have the same number.',
    'In one move you take out any folder, the others close the gap, and you put it back at the far left or at the far right. There is no room to push it in between two others.',
    'Return the fewest moves after which the numbers never get smaller from left to right. If the shelf is in order already, that is 0.',
  ],
  call: {
    name: 'fewestMoves',
    takes: { folders: { type: 'int[]', label: 'Numbers from left to right', min: 1, max: 1000000000, least: 1, upTo: 200000, most: 8 } },
    gives: 'int',
  },
  examples: [
    { in: { folders: [46, 20, 31, 12, 31, 20, 46, 58] }, out: 4, why: 'The first 20, both 31 and the second 46 stay. The other 20 and then 12 go to the left end, the other 46 and then 58 to the right end.' },
    { in: { folders: [70, 25, 25, 70, 70, 25] }, out: 2, why: 'The first 70 goes to the right and the last 25 to the left. Of both numbers only some of the folders stay.' },
    { in: { folders: [64, 48, 33, 17] }, out: 3, why: 'They stand exactly backwards. Any one of them may stay, and the other three have to move.' },
  ],
  limits: [
    { is: '1 to 200,000 folders', so: 'If you begin anew for every number that could be the smallest one to stay, that can be 20 billion steps.' },
    { is: 'Each number between 1 and 1,000,000,000', so: 'The next larger number on the shelf can be far away. Only the order of the numbers counts.' },
  ],
  hints: [
    'Look at the folders that are never touched. How do they stand to each other, and where can all the others end up?',
    'A moved folder never gets between two that stay. So what has to happen to a folder whose number lies between the numbers of two others that stay?',
    'What stays is a piece of the sorted shelf without a gap. In the middle of this piece each number stays with all its folders. But what about its smallest and its largest number?',
  ],
  asks: {
    views: { folders: { type: 'row', label: 'shelf', index: false } },
    *steps({ folders }) {
      const draw = (say, cells, tone = {}) => ({ say, folders: { cells, tone } })
      yield draw('Eight folders stand on a shelf. Two numbers can be equal.', folders)
      yield draw('A move: take out 12, close the gap, and put it back at the left end.', [12, 46, 20, 31, 31, 20, 46, 58], { now: [0] })
      yield draw('The right end is allowed too. Here 46 went there.', [12, 20, 31, 31, 20, 46, 58, 46], { now: [7], kept: [0] })
      yield draw('Putting the second 20 directly behind the first one is not allowed. Only the two ends are free.', [12, 20, 31, 31, 20, 46, 58, 46], { bad: [4], pair: [1] })
      yield draw('In the end no number may be followed by a smaller one. For this shelf 4 moves are enough, and 3 are not.', [...folders].sort((a, b) => a - b), { good: range(0, 8) })
    },
  },
  hidden: [
    { name: 'A single folder', in: { folders: [7] }, breaks: 'Waiting for a second number before anything may stay. One folder is in order.' },
    { name: 'The same number everywhere', in: { folders: [5, 5, 5, 5] }, breaks: 'Asking for numbers that really grow. Equal numbers side by side are in order, so nothing moves.' },
    { name: 'One number stands in the wrong place', in: { folders: [10, 30, 20, 40] }, breaks: 'Letting 10, 30 and 40 stay and moving only the 20. It belongs between them, and no move puts it there.', catches: ['Keeps the longest row that rises'] },
    { name: 'The largest number twice', in: { folders: [35, 15, 25, 35] }, breaks: 'Letting a number stay only with all its folders. The 35 at the end may stay while the other one goes to the right.', catches: ['Lets a number stay only with all its folders', 'Lets only the smallest number stay in part'] },
    { name: 'The smallest number twice', in: { folders: [15, 25, 35, 15] }, breaks: 'Moving both 15 because one of them stands wrong. The first one can stay, and the other one goes to the left.', catches: ['Lets a number stay only with all its folders'] },
    { name: 'Two numbers, both only in part', in: { folders: [8, 8, 3, 3, 3, 8, 8, 8, 3] }, breaks: 'Always keeping one of two neighbouring numbers whole. Here three times 3 and three times 8 stay, and two 8 and one 3 move.', catches: ['Keeps one of two neighbours whole', 'Lets a number stay only with all its folders'] },
    { name: 'Numbers far apart', in: { folders: [1, 900, 1000000000] }, breaks: 'Looking for the number that is smaller by exactly one. The neighbour of 900 is 1 here, and all three stand rightly.', catches: ['Looks for the number that is one smaller'] },
    { name: 'Backwards', in: { folders: [90, 72, 55, 41, 28] }, breaks: 'Moving all five. One folder can always stay, and the others go to its left or right.' },
    { name: 'The middle number is torn apart', in: { folders: [20, 10, 10, 20, 30, 30] }, breaks: 'Letting 10, 10, 20, 30, 30 stay, although another 20 stands in front of them. A number in the middle has to stay with all its folders.', catches: ['Keeps the longest row that rises'] },
    { name: 'Largest size, already in order', size: 200000, make: 'worst', want: () => 0, breaks: 'Beginning anew for every smallest number. Each time the row goes on to the far right, 20 billion steps in total.', catches: ['every-smallest-number'] },
    { name: 'Largest size, two halves exchanged', size: 200000, make: (r, n) => ({ folders: r.list(n, (i) => 5 * ((i + (n >> 1)) % n) + r.int(1, 5)) }), want: ({ folders }) => folders.length >> 1, breaks: 'Beginning anew for every smallest number once more. Both halves stand in order, and each start runs to the end of its half.', catches: ['every-smallest-number'] },
    { name: 'Largest size, only four numbers', size: 200000, make: (r, n) => ({ folders: r.list(n, (i) => r.int(1, 2) + (i > n >> 1 ? r.int(0, 2) : 0)) }), breaks: 'Comparing each folder of one number with each folder of the next. That can be billions of pairs.' },
    { name: 'Largest size, by chance', size: 200000, make: (r, n) => ({ folders: r.ints(n, 1, 1000000000) }), breaks: 'Searching the shelf again for each number. There are about 200,000 different ones.' },
  ],
  // Few different numbers, so that they are torn apart often, and sometimes a shelf that is nearly in order
  random(r, n = r.int(1, 8)) {
    if (n > 8) return { folders: r.ints(n, 1, 1000000000) }
    const numbers = r.int(1, 5), gap = r.pick([1, 1, 4]), folders = r.ints(n, 1, numbers).map((x) => x * gap)
    if (r.chance(0.4)) { folders.sort((a, b) => a - b); for (let k = r.int(1, 2); k > 0; k--) folders.splice(r.int(0, n - 1), 0, folders.splice(r.int(0, n - 1), 1)[0]) }
    return { folders }
  },
  worst: (n) => ({ folders: Array.from({ length: n }, (_, i) => 3 * i + 1) }),

  approaches: [
    {
      id: 'every-smallest-number',
      name: 'Try every smallest number that stays',
      time: 'O(n²)', space: 'O(n)',
      cost: 'There can be n different numbers, and from each one the row may go on through all larger ones. On a sorted shelf with 200,000 folders that is 20 billion steps.',
      idea: [
        'Do not count the moves, count the folders that stay. They are never touched, so they have to stand in the right order already. And since the others only go to the two ends, nothing can come in between: what stays is a piece of the sorted shelf without a gap.',
        'So choose the smallest number that stays, and go up from it, number by number. A number in the middle of the piece has to stay with all its folders, and all of them have to stand behind those of the number before.',
        'The two ends of the piece are freer. Of the smallest number only those folders stay that stand in front of the next number, the rest goes to the left. Of the largest number only those stay that stand behind the number before.',
      ],
      right: 'A folder that is moved ends up to the left of all that stay or to the right of all of them. So if its number lies between two numbers that stay, it is in the wrong place for ever. Hence these numbers stay completely. Any piece like that can also be reached: the smaller ones go to the left, the largest of them first, and the larger ones to the right, the smallest first. That is one move for each folder that does not stay, and with fewer moves another folder would have to stay.',
      use: 'For a few thousand folders. It is quick on a shelf in disorder, because the row soon breaks off.',
      views: { shelf: { type: 'row', label: 'shelf', index: false }, rows: { type: 'grid', label: 'where each number stands', look: 'table' } },
      *steps({ folders }) {
        const n = folders.length, rows = placesOf(folders), numbers = numbersOf(folders), left = numbers.map(String), cells = rows.map((row, y) => range(0, n).map((i) => (row.includes(i) ? numbers[y] : '')))
        let best = 0
        yield { at: 'places', say: `Give each number a line of its own, the smallest at the top. What may stay goes ${rows.length > 1 ? 'down line by line and never back to the left' : 'along this one line'}.`, vars: { best }, shelf: { cells: folders }, rows: { rows: cells, left } }
        for (let low = 0; low < rows.length; low++) {
          const block = blockFrom(rows, low), top = rows.findLastIndex((row) => row.some((p) => block.includes(p))), better = block.length > best, next = rows[top + 1]
          best = Math.max(best, block.length)
          const stop = next && top > low && rows[top].every((p) => block.includes(p)) && next.every((p) => p < rows[top].at(-1)) ? ` All of ${numbers[top + 1]} stand too far left.` : ''
          const torn = better && next && top > low && !rows[top].every((p) => block.includes(p)) ? ` Not every ${numbers[top]} can stay, so the row ends there.` : ''
          yield { at: ['low', ...(low + 1 < rows.length ? ['whole'] : []), ...(low + 2 < rows.length ? ['part'] : [])], say: `${numbers[low]} as the smallest one: at best ${few([...block].sort((a, b) => a - b).map((p) => folders[p]))} stay${block.length === 1 ? 's' : ''}, ${foldersOf(block.length)}.${stop || torn}${better ? '' : ' No better than before.'}`, vars: { low, best }, shelf: { cells: folders, tone: { [better ? 'good' : 'pair']: block } }, rows: { rows: cells, left, tone: { [better ? 'good' : 'pair']: rows.flatMap((row, y) => row.filter((p) => block.includes(p)).map((p) => [y, p])), gone: range(0, low).flatMap((y) => rows[y].map((p) => [y, p])) } } }
        }
        const stay = stayOf(folders), on = (yes) => rows.flatMap((row, y) => row.filter((p) => stay.includes(p) === yes).map((p) => [y, p]))
        yield { at: 'end', say: `At most ${foldersOf(best)} can stay, so the other ${n - best} ${n - best === 1 ? 'has' : 'have'} to move: ${n} − ${best} = ${n - best}.`, vars: { best }, shelf: { cells: folders, tone: { good: stay, bad: range(0, n).filter((p) => !stay.includes(p)) } }, rows: { rows: cells, left, tone: { good: on(true), bad: on(false) } } }
        return n - best
      },
      code: {
        python: `
def before(row, place):
    count = 0
    while count < len(row) and row[count] < place:
        count += 1
    return count

def fewest_moves(folders):
    places = {}
    for i, number in enumerate(folders):                 #@ places
        places.setdefault(number, []).append(i)          #@ places
    rows, best = [places[number] for number in sorted(places)], 0   #@ places
    for low in range(len(rows)):
        best = max(best, len(rows[low]))                 #@ low
        if low + 1 == len(rows):                         #@ low
            break
        above, gone = rows[low + 1], 0                   #@ low
        for i, place in enumerate(rows[low]):            #@ low
            while gone < len(above) and above[gone] < place:   #@ low
                gone += 1
            best = max(best, i + 1 + len(above) - gone)  #@ low
        kept = before(rows[low], above[0])               #@ whole
        for v in range(low + 1, len(rows)):              #@ whole
            kept += len(rows[v])                         #@ whole
            best = max(best, kept)                       #@ whole
            if v + 1 == len(rows):                       #@ whole
                break
            last, above = rows[v][-1], rows[v + 1]       #@ part
            best = max(best, kept + len(above) - before(above, last))   #@ part
            if above[0] < last:                          #@ part
                break
    return len(folders) - best                           #@ end
`,
        js: `
function before(row, place) {
  let count = 0;
  while (count < row.length && row[count] < place) count++;
  return count;
}

function fewestMoves(folders) {
  const places = new Map();                              //@ places
  folders.forEach((number, i) => {                       //@ places
    if (!places.has(number)) places.set(number, []);     //@ places
    places.get(number).push(i);                          //@ places
  });
  const numbers = [...places.keys()].sort((a, b) => a - b);   //@ places
  const rows = numbers.map((number) => places.get(number));   //@ places
  let best = 0;                                          //@ places
  for (let low = 0; low < rows.length; low++) {
    best = Math.max(best, rows[low].length);             //@ low
    if (low + 1 === rows.length) break;                  //@ low
    const next = rows[low + 1];                          //@ low
    let gone = 0;                                        //@ low
    rows[low].forEach((place, i) => {                    //@ low
      while (gone < next.length && next[gone] < place) gone++;   //@ low
      best = Math.max(best, i + 1 + next.length - gone); //@ low
    });
    let kept = before(rows[low], next[0]);               //@ whole
    for (let v = low + 1; v < rows.length; v++) {        //@ whole
      kept += rows[v].length;                            //@ whole
      best = Math.max(best, kept);                       //@ whole
      if (v + 1 === rows.length) break;                  //@ whole
      const last = rows[v][rows[v].length - 1], above = rows[v + 1];   //@ part
      best = Math.max(best, kept + above.length - before(above, last));   //@ part
      if (above[0] < last) break;                        //@ part
    }
  }
  return folders.length - best;                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int before(List<Integer> row, int place) {
    int count = 0;
    while (count < row.size() && row.get(count) < place) count++;
    return count;
  }

  static int fewestMoves(int[] folders) {
    TreeMap<Integer, List<Integer>> places = new TreeMap<>();   //@ places
    for (int i = 0; i < folders.length; i++) {           //@ places
      places.computeIfAbsent(folders[i], number -> new ArrayList<>()).add(i);   //@ places
    }
    List<List<Integer>> rows = new ArrayList<>(places.values());   //@ places
    int best = 0;                                        //@ places
    for (int low = 0; low < rows.size(); low++) {
      best = Math.max(best, rows.get(low).size());       //@ low
      if (low + 1 == rows.size()) break;                 //@ low
      List<Integer> row = rows.get(low), next = rows.get(low + 1);   //@ low
      int gone = 0;                                      //@ low
      for (int i = 0; i < row.size(); i++) {             //@ low
        while (gone < next.size() && next.get(gone) < row.get(i)) gone++;   //@ low
        best = Math.max(best, i + 1 + next.size() - gone);   //@ low
      }
      int kept = before(row, next.get(0));               //@ whole
      for (int v = low + 1; v < rows.size(); v++) {      //@ whole
        kept += rows.get(v).size();                      //@ whole
        best = Math.max(best, kept);                     //@ whole
        if (v + 1 == rows.size()) break;                 //@ whole
        int last = rows.get(v).get(rows.get(v).size() - 1);   //@ part
        List<Integer> above = rows.get(v + 1);           //@ part
        best = Math.max(best, kept + above.size() - before(above, last));   //@ part
        if (above.get(0) < last) break;                  //@ part
      }
    }
    return folders.length - best;                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <map>
#include <vector>
using namespace std;

int before(const vector<int>& row, int place) {
  int count = 0;
  while (count < (int)row.size() && row[count] < place) count++;
  return count;
}

int fewestMoves(const vector<int>& folders) {
  map<int, vector<int>> places;                          //@ places
  for (int i = 0; i < (int)folders.size(); i++) {        //@ places
    places[folders[i]].push_back(i);                     //@ places
  }
  vector<vector<int>> rows;                              //@ places
  for (auto& entry : places) rows.push_back(entry.second);   //@ places
  int count = rows.size(), best = 0;                     //@ places
  for (int low = 0; low < count; low++) {
    int size = rows[low].size(), gone = 0;               //@ low
    best = max(best, size);                              //@ low
    if (low + 1 == count) break;                         //@ low
    const vector<int>& next = rows[low + 1];             //@ low
    int others = next.size();                            //@ low
    for (int i = 0; i < size; i++) {                     //@ low
      while (gone < others && next[gone] < rows[low][i]) gone++;   //@ low
      best = max(best, i + 1 + others - gone);           //@ low
    }
    int kept = before(rows[low], next[0]);               //@ whole
    for (int v = low + 1; v < count; v++) {              //@ whole
      kept += rows[v].size();                            //@ whole
      best = max(best, kept);                            //@ whole
      if (v + 1 == count) break;                         //@ whole
      int last = rows[v].back();                         //@ part
      const vector<int>& above = rows[v + 1];            //@ part
      best = max(best, kept + (int)above.size() - before(above, last));   //@ part
      if (above[0] < last) break;                        //@ part
    }
  }
  return folders.size() - best;                          //@ end
}
`,
      },
    },
    {
      id: 'three-counts-for-each-number',
      name: 'Keep three counts for each number',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting the numbers takes about 3.5 million comparisons for 200,000 folders. Then one walk along the shelf follows, with a few additions for each folder.',
      idea: [
        'Walk along the shelf once, from left to right, and ask for each number: how many folders can stay so far if this number is the last one of them? That depends only on the next smaller number on the shelf.',
        'Three cases run side by side. `lowest` counts the folders of a number that have gone by, in case it is the smallest one that stays. `whole` belongs to a number that stays with all its folders. `highest` belongs to one that may begin late, in case it is the largest one.',
        'A folder may follow any folders of the smaller number, if that one is the bottom of the piece. It may also follow a whole piece that ends with the smaller number, but only if no folder of that number is still to come.',
      ],
      right: 'What stays is a piece of the sorted shelf without a gap, as shown above. Such a piece ends with some folders of its largest number, and in front of them stands one of three things: nothing, a few folders of the smaller number, or a piece in which the smaller number is whole. In the last case all folders of the smaller number must have gone by, and that is looked up before `whole` is used. The walk tries all three at every folder, so the best piece is among them. Each count only looks at folders further left, so the order on the shelf is right by itself.',
      use: 'For every size. One walk is enough, once the numbers have been replaced by their ranks.',
      views: { shelf: { type: 'row', label: 'shelf', index: false }, counts: { type: 'grid', label: 'folders that can stay so far', look: 'table' } },
      *steps({ folders }) {
        const n = folders.length, numbers = numbersOf(folders), k = numbers.length, toCome = Array(k + 1).fill(0), lowest = Array(k + 1).fill(0), whole = Array(k + 1).fill(0), highest = Array(k + 1).fill(0)
        const rankOf = (x) => numbers.indexOf(x) + 1, left = numbers.map(String), top = ['lowest', 'whole', 'highest']
        for (const x of folders) toCome[rankOf(x)]++
        const draw = (tone = {}) => ({ rows: range(1, k + 1).map((v) => [lowest[v], whole[v], highest[v]]), left, top, tone })
        let best = 0
        yield { at: 'rank', say: `${k === 1 ? 'There is one number' : `${k} different numbers`}, from small to large. For each one count what can stay if it is the largest number of the piece.`, vars: { best }, shelf: { cells: folders }, counts: draw() }
        for (const [i, x] of folders.entries()) {
          const v = rankOf(x), done = toCome[v - 1] === 0, below = done ? whole[v - 1] : 0, had = highest[v], part = lowest[v - 1], first = lowest[v] === 0, y = numbers[v - 2]
          if (first) whole[v] = Math.max(part, below)
          whole[v]++; lowest[v]++; toCome[v]--
          highest[v] = Math.max(had, part, below) + 1
          const better = highest[v] > best, from = highest[v] - 1
          best = Math.max(best, highest[v])
          const why = !from ? 'Nothing fits in front of it' : below === from && below > part ? `Every ${y} has gone by, and the piece up to there keeps ${foldersOf(below)}` : had === from && had > part ? `It joins the ${x} before it` : part === 1 ? `One ${y} can stay in front of it` : `${part} folders with ${y} can stay in front of it`
          const tone = { now: [[v - 1, 0], [v - 1, 1], [v - 1, 2]], ...(from && had !== from || (from && had === part) ? { pair: [[v - 2, below === from && below > part ? 1 : 0]] } : {}) }
          yield { at: ['below', ...(first ? ['first'] : []), 'count'], say: `${x}: ${why[0].toLowerCase() === why[0] ? why : why[0].toLowerCase() + why.slice(1)}. So up to here ${foldersOf(highest[v])} can stay${better ? '' : ', no better than before'}.`, vars: { below, best }, shelf: { cells: folders, tone: { kept: range(0, i), now: [i] } }, counts: draw(tone) }
        }
        const stay = stayOf(folders), v = range(1, k + 1).find((u) => highest[u] === best)
        yield { at: 'end', say: `The best number in the last column is ${best}. These folders stay, and the other ${n - best} ${n - best === 1 ? 'goes' : 'go'} to the ends: ${n} − ${best} = ${n - best}.`, vars: { best }, shelf: { cells: folders, tone: { good: stay, bad: range(0, n).filter((p) => !stay.includes(p)) } }, counts: draw({ good: [[v - 1, 2]] }) }
        return n - best
      },
      code: {
        python: `
def fewest_moves(folders):
    numbers = sorted(set(folders))                       #@ rank
    rank = {number: v + 1 for v, number in enumerate(numbers)}   #@ rank
    to_come = [0] * (len(numbers) + 1)                   #@ rank
    for number in folders:                               #@ rank
        to_come[rank[number]] += 1                       #@ rank
    lowest, whole = [0] * len(to_come), [0] * len(to_come)   #@ rank
    highest, best = [0] * len(to_come), 0                #@ rank
    for number in folders:
        v = rank[number]                                 #@ below
        below = whole[v - 1] if to_come[v - 1] == 0 else 0   #@ below
        if lowest[v] == 0:                               #@ below
            whole[v] = max(lowest[v - 1], below)         #@ first
        whole[v] += 1                                    #@ count
        lowest[v] += 1                                   #@ count
        highest[v] = max(highest[v], lowest[v - 1], below) + 1   #@ count
        to_come[v] -= 1                                  #@ count
        best = max(best, highest[v])                     #@ count
    return len(folders) - best                           #@ end
`,
        js: `
function fewestMoves(folders) {
  const numbers = [...new Set(folders)].sort((a, b) => a - b);   //@ rank
  const rank = new Map(numbers.map((number, v) => [number, v + 1]));   //@ rank
  const toCome = new Array(numbers.length + 1).fill(0);  //@ rank
  for (const number of folders) toCome[rank.get(number)]++;   //@ rank
  const lowest = toCome.map(() => 0), whole = [...lowest], highest = [...lowest];   //@ rank
  let best = 0;                                          //@ rank
  for (const number of folders) {
    const v = rank.get(number);                          //@ below
    const below = toCome[v - 1] === 0 ? whole[v - 1] : 0;   //@ below
    if (lowest[v] === 0) {                               //@ below
      whole[v] = Math.max(lowest[v - 1], below);         //@ first
    }
    whole[v]++;                                          //@ count
    lowest[v]++;                                         //@ count
    highest[v] = Math.max(highest[v], lowest[v - 1], below) + 1;   //@ count
    toCome[v]--;                                         //@ count
    best = Math.max(best, highest[v]);                   //@ count
  }
  return folders.length - best;                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestMoves(int[] folders) {
    int[] numbers = Arrays.stream(folders).sorted().distinct().toArray();   //@ rank
    int[] toCome = new int[numbers.length + 1], ranks = new int[folders.length];   //@ rank
    for (int i = 0; i < folders.length; i++) {           //@ rank
      ranks[i] = Arrays.binarySearch(numbers, folders[i]) + 1;   //@ rank
      toCome[ranks[i]]++;                                //@ rank
    }
    int[] lowest = new int[toCome.length], whole = new int[toCome.length];   //@ rank
    int[] highest = new int[toCome.length];              //@ rank
    int best = 0;                                        //@ rank
    for (int v : ranks) {                                //@ below
      int below = toCome[v - 1] == 0 ? whole[v - 1] : 0; //@ below
      if (lowest[v] == 0) {                              //@ below
        whole[v] = Math.max(lowest[v - 1], below);       //@ first
      }
      whole[v]++;                                        //@ count
      lowest[v]++;                                       //@ count
      highest[v] = Math.max(highest[v], Math.max(lowest[v - 1], below)) + 1;   //@ count
      toCome[v]--;                                       //@ count
      best = Math.max(best, highest[v]);                 //@ count
    }
    return folders.length - best;                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestMoves(const vector<int>& folders) {
  vector<int> numbers = folders;                         //@ rank
  sort(numbers.begin(), numbers.end());                  //@ rank
  numbers.erase(unique(numbers.begin(), numbers.end()), numbers.end());   //@ rank
  vector<int> toCome(numbers.size() + 1, 0), ranks;      //@ rank
  for (int number : folders) {                           //@ rank
    int place = lower_bound(numbers.begin(), numbers.end(), number) - numbers.begin();   //@ rank
    ranks.push_back(place + 1);                          //@ rank
    toCome[place + 1]++;                                 //@ rank
  }
  vector<int> lowest(toCome.size(), 0), whole = lowest, highest = lowest;   //@ rank
  int best = 0;                                          //@ rank
  for (int v : ranks) {                                  //@ below
    int below = toCome[v - 1] == 0 ? whole[v - 1] : 0;   //@ below
    if (lowest[v] == 0) {                                //@ below
      whole[v] = max(lowest[v - 1], below);              //@ first
    }
    whole[v]++;                                          //@ count
    lowest[v]++;                                         //@ count
    highest[v] = max({highest[v], lowest[v - 1], below}) + 1;   //@ count
    toCome[v]--;                                         //@ count
    best = max(best, highest[v]);                        //@ count
  }
  return folders.size() - best;                          //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Keeps the longest row that rises',
      js: `
function fewestMoves(folders) {
  const ends = [];
  for (const number of folders) {
    let low = 0, high = ends.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (ends[middle] <= number) low = middle + 1;
      else high = middle;
    }
    ends[low] = number;
  }
  return folders.length - ends.length;
}
`,
    },
    {
      name: 'Lets a number stay only with all its folders',
      js: `
function fewestMoves(folders) {
  const first = new Map(), last = new Map(), count = new Map();
  folders.forEach((number, i) => {
    if (!first.has(number)) first.set(number, i);
    last.set(number, i);
    count.set(number, (count.get(number) ?? 0) + 1);
  });
  const numbers = [...count.keys()].sort((a, b) => a - b);
  let kept = 0, best = 0;
  numbers.forEach((number, v) => {
    const fits = v > 0 && last.get(numbers[v - 1]) < first.get(number);
    kept = (fits ? kept : 0) + count.get(number);
    best = Math.max(best, kept);
  });
  return folders.length - best;
}
`,
    },
    {
      name: 'Lets only the smallest number stay in part',
      js: `
function fewestMoves(folders) {
  const numbers = [...new Set(folders)].sort((a, b) => a - b);
  const rank = new Map(numbers.map((number, v) => [number, v + 1]));
  const toCome = new Array(numbers.length + 1).fill(0);
  for (const number of folders) toCome[rank.get(number)]++;
  const lowest = toCome.map(() => 0), whole = [...lowest];
  let best = 0;
  for (const number of folders) {
    const v = rank.get(number);
    const below = toCome[v - 1] === 0 ? whole[v - 1] : 0;
    if (lowest[v] === 0) whole[v] = Math.max(lowest[v - 1], below);
    whole[v]++;
    lowest[v]++;
    toCome[v]--;
    best = Math.max(best, whole[v]);
  }
  return folders.length - best;
}
`,
    },
    {
      name: 'Keeps one of two neighbours whole',
      js: `
function fewestMoves(folders) {
  const numbers = [...new Set(folders)].sort((a, b) => a - b);
  const rank = new Map(numbers.map((number, v) => [number, v + 1]));
  const toCome = new Array(numbers.length + 1).fill(0);
  for (const number of folders) toCome[rank.get(number)]++;
  const lowest = toCome.map(() => 0), whole = [...lowest], highest = [...lowest];
  let best = 0;
  for (const number of folders) {
    const v = rank.get(number);
    const below = toCome[v - 1] === 0 ? whole[v - 1] : 0;
    if (lowest[v] === 0) whole[v] = Math.max(lowest[v - 1], below);
    whole[v]++;
    lowest[v]++;
    highest[v] = Math.max(highest[v], below) + 1;
    toCome[v]--;
    best = Math.max(best, highest[v], whole[v]);
  }
  return folders.length - best;
}
`,
    },
    {
      name: 'Looks for the number that is one smaller',
      js: `
function fewestMoves(folders) {
  const toCome = new Map(), lowest = new Map(), whole = new Map(), highest = new Map();
  const of = (counts, number) => counts.get(number) ?? 0;
  for (const number of folders) toCome.set(number, of(toCome, number) + 1);
  let best = 0;
  for (const number of folders) {
    const part = of(lowest, number - 1);
    const below = of(toCome, number - 1) === 0 ? of(whole, number - 1) : 0;
    if (of(lowest, number) === 0) whole.set(number, Math.max(part, below));
    whole.set(number, of(whole, number) + 1);
    lowest.set(number, of(lowest, number) + 1);
    highest.set(number, Math.max(of(highest, number), part, below) + 1);
    toCome.set(number, of(toCome, number) - 1);
    best = Math.max(best, of(highest, number));
  }
  return folders.length - best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Leaving out numbers that lie between', text: 'The longest row that rises would be 20, 31, 31, 46, 58, but the first 46 belongs between 31 and 58. A moved folder only gets to one of the two ends, so 58 cannot stay.', wrong: 'Keeps the longest row that rises', shows: { folders: [46, 20, 31, 12, 31, 20, 46, 58] } },
    { title: 'All folders of a number or none', text: 'That is right for the numbers in the middle of the piece. Its smallest and its largest number may be split: the rest of them goes to the end where it belongs anyway.', wrong: 'Lets a number stay only with all its folders', shows: { folders: [15, 25, 35, 15] } },
    { title: 'Splitting only at the lower end', text: 'What holds for the smallest number holds for the largest one too. Here the 35 at the right end can stay, and the other 35 is put behind it.', wrong: 'Lets only the smallest number stay in part', shows: { folders: [35, 15, 25, 35] } },
    { title: 'Two numbers, and both are split', text: 'If only two neighbouring numbers stay, neither of them has to be whole. The place where the first one ends and the second one begins can be anywhere.', wrong: 'Keeps one of two neighbours whole', shows: { folders: [70, 25, 25, 70, 70, 25] } },
    { title: 'Counting down by one', text: 'The neighbour of a number is the next smaller one on the shelf, and that may be smaller by thousands. Replace the numbers by their ranks first.', wrong: 'Looks for the number that is one smaller', shows: { folders: [6, 350, 9000] } },
  ],
  questions: [
    { q: 'How do I get the moves themselves?', a: 'Mark what stays. Then move the smaller folders to the left, beginning with the largest of them, and the larger ones to the right, beginning with the smallest. For the split numbers the rest goes to its own side.' },
    { q: 'What if all numbers are different?', a: 'Then nothing can be split, and one count is enough: a number goes on with the row of its smaller neighbour if that one stands further left, and otherwise begins a new one.' },
    { q: 'And if folders may only be moved to the left end?', a: 'Then the largest number has to stay. Go from the right end to the left, look for the numbers from large to small, and count how many you find in this order.' },
    { q: 'Why is this not the longest rising row?', a: 'That row may leave out numbers, because there a folder can be pushed in anywhere. Here a folder can only go to the ends, and so no number in between may be missing.' },
  ],
  related: ['longest-increasing-subsequence', 'sort-by-flipping-the-front', 'replace-numbers-by-their-rank', 'fewest-swaps-to-sort'],
}
