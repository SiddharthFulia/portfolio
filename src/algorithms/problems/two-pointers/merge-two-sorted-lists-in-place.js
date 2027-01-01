const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const inOrder = (xs) => [...xs].sort((a, b) => a - b)
const files = (n) => `${n} ${n === 1 ? 'file' : 'files'}`

export default {
  rank: 198,
  title: 'Merge two sorted lists from the back',
  also: ['merge sorted array', 'merge two sorted arrays in place'],
  level: 'easy',
  sections: ['sorting'],
  tags: ['two pointers', 'sorting'],
  topics: ['arrays', 'sorting'],
  about: 'A sorted list has free room at its end for a second sorted one. Bring both into order there, without a third list.',

  task: [
    'Files stand on a `shelf` in rising order of their numbers. Behind them there is free room, and a free place holds a 0. A box arrives with more files, the list `extra`, also in rising order. The free room is exactly as long as `extra`.',
    'Put all files on the shelf so that the numbers rise from the first place to the last. Change the shelf itself and return it. Numbers may be equal, and there can be real files with the number 0, too.',
    'The number of files on the shelf at the start is the length of `shelf` minus the length of `extra`.',
  ],
  call: {
    name: 'mergeInto',
    takes: {
      shelf: { type: 'int[]', label: 'Shelf with free places', min: 0, max: 1000000, least: 1, upTo: 100000, most: 9 },
      extra: { type: 'int[]', label: 'Extra files', min: 0, max: 1000000, least: 0, upTo: 50000, most: 6 },
    },
    gives: 'int[]',
    valid({ shelf, extra }) {
      const filled = shelf.length - extra.length
      if (filled < 0) return `Shelf: it has ${shelf.length} places, but ${extra.length} extra files have to fit on it.`
      if (shelf.slice(filled).some((x) => x !== 0)) return `Shelf: the last ${extra.length} places have to be free, that is 0.`
      if (shelf.some((x, i) => i > 0 && i < filled && x < shelf[i - 1])) return 'Shelf: the files have to be in rising order.'
      if (extra.some((x, i) => i > 0 && x < extra[i - 1])) return 'Extra files: they have to be in rising order.'
    },
  },
  examples: [
    { in: { shelf: [2, 5, 9, 12, 0, 0, 0], extra: [1, 6, 9] }, out: [1, 2, 5, 6, 9, 9, 12], why: 'Four files were there, three come in. File 1 has to go to the very front, and the two 9s stand next to each other.' },
    { in: { shelf: [0, 3, 0, 0], extra: [4, 8] }, out: [0, 3, 4, 8], why: 'The first 0 is a file, the last two are free places. The extra files fit in behind without moving anything.' },
    { in: { shelf: [0, 0], extra: [7, 7] }, out: [7, 7], why: 'There is no file on the shelf, both places are free.' },
    { in: { shelf: [6, 11], extra: [] }, out: [6, 11], why: 'The box was empty, so the shelf stays as it is.' },
  ],
  limits: [
    { is: '1 to 100,000 places on the shelf', so: 'If every new file pushes the ones behind it, that can be 2.5 billion moves. Each file should move once.' },
    { is: '0 to 50,000 extra files', so: 'Up to half of the shelf is free in the largest tests. That is all the room you need.' },
    { is: 'Each number between 0 and 1,000,000', so: 'A 0 may be a file or a free place. Only the lengths of the lists tell you which.' },
  ],
  hints: [
    'Merging is easy if you always compare the front of both lists and write the smaller one down. Try it directly on the shelf. What gets lost?',
    'The free places are at the end. Which file belongs at the very last place, and where can it only come from?',
    'Compare the last file of the shelf with the last extra one, and write the larger one to the last free place. Go on like this from the back to the front. When may you stop?',
  ],
  asks: {
    views: { shelf: { type: 'row', label: 'shelf' }, extra: { type: 'row', label: 'extra' } },
    *steps({ shelf, extra }) {
      const draw = (say, cells, tone = {}, more = {}) => ({ say, shelf: { cells, tone }, extra: { cells: extra, tone: more } })
      yield draw('Four files stand on the shelf in rising order. The three 0s behind them are free places.', shelf, { gone: [4, 5, 6] })
      yield draw('Three more files wait in a box, sorted as well.', shelf, { gone: [4, 5, 6] }, { now: [0, 1, 2] })
      yield draw('Laying them into the free places is not enough. The 1 stands behind the 12, and that is not in order.', [2, 5, 9, 12, 1, 6, 9], { bad: [3, 4] }, { gone: [0, 1, 2] })
      yield draw('This is asked for: all seven files on the same shelf, from the smallest number to the largest. Both 9s are there.', [1, 2, 5, 6, 9, 9, 12], { good: range(0, 7) }, { gone: [0, 1, 2] })
    },
  },
  cases: [
    { name: 'One file on each side', in: { shelf: [4, 0], extra: [3] } },
    { name: 'All extra files come first', in: { shelf: [7, 8, 9, 0, 0], extra: [1, 2] } },
    { name: 'All extra files come last', in: { shelf: [1, 2, 0, 0, 0], extra: [3, 4, 5] } },
    { name: 'Only equal numbers', in: { shelf: [5, 5, 0, 0], extra: [5, 5] } },
    { name: 'Files with the number 0', in: { shelf: [0, 0, 6, 0, 0], extra: [0, 2] } },
    { name: 'File 0, then larger ones', in: { shelf: [0, 4, 7, 0], extra: [5] } },
    { name: 'In turns', in: { shelf: [1, 3, 5, 0, 0, 0], extra: [2, 4, 6] } },
    { name: 'One, two and three digits', in: { shelf: [9, 100, 0, 0], extra: [10, 11] } },
    { name: 'Largest number', in: { shelf: [1000000, 0], extra: [1000000] } },
    { name: 'An empty shelf and one file', in: { shelf: [0], extra: [7] } },
  ],
  large: [1000, 100000],
  random(r, n) {
    const size = n ?? r.int(1, 9), m = n ? n >> 1 : r.int(0, Math.min(6, size)), far = n ? 1000000 : r.pick([5, 12, 30])
    return { shelf: [...inOrder(r.ints(size - m, 0, far)), ...Array(m).fill(0)], extra: inOrder(r.ints(m, 0, far)) }
  },
  worst(n) {
    const m = n >> 1
    return { shelf: [...range(m, n), ...Array(m).fill(0)], extra: range(0, m) }
  },

  approaches: [
    {
      id: 'append-and-sort',
      name: 'Lay them behind and sort the shelf',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'n is the number of places on the shelf. Laying down takes one step for each extra file, sorting n log n. How much memory the sorting takes depends on the language, up to n.',
      idea: ['Put the extra files into the free places, one after the other.', 'Now all files are on the shelf, but the second part starts anew with small numbers. Sort the whole shelf.'],
      right: 'After the first step the shelf holds every file, the old ones and the new ones, and no free place is left. Sorting changes only the order. So the result has the right files in the right order.',
      use: 'Two lines, and fine for everyday lists. It gives away that both lists are sorted already.',
      views: { shelf: { type: 'row', label: 'shelf' }, extra: { type: 'row', label: 'extra' } },
      *steps({ shelf, extra }) {
        const n = shelf.length, filled = n - extra.length
        yield { at: 'begin', say: filled ? `The shelf has ${n} places and ${files(extra.length)} ${extra.length === 1 ? 'comes' : 'come'} in. So the first ${filled} ${filled === 1 ? 'place is' : 'places are'} taken.` : 'All places are free, there is no file on the shelf.', vars: { filled }, shelf: { cells: shelf, tone: { gone: range(filled, n) } }, extra: { cells: extra } }
        for (let j = 0; j < extra.length; j++) {
          shelf[filled + j] = extra[j]
          yield { at: 'lay', say: `Lay the ${extra[j]} into the free place ${filled + j}.`, vars: { filled, j }, shelf: { cells: shelf, tone: { good: [filled + j], gone: range(filled + j + 1, n) } }, extra: { cells: extra, at: { j }, tone: { gone: range(0, j), now: [j] } } }
        }
        shelf.sort((a, b) => a - b)
        yield { at: 'sort', say: 'Everything is on the shelf. Sort it from small to large, and that is the answer.', vars: { filled }, shelf: { cells: shelf, tone: { good: range(0, n) } }, extra: { cells: extra, tone: { gone: range(0, extra.length) } } }
        return shelf
      },
      code: {
        python: `
def merge_into(shelf, extra):
    filled = len(shelf) - len(extra)         #@ begin
    for j in range(len(extra)):
        shelf[filled + j] = extra[j]         #@ lay
    shelf.sort()                             #@ sort
    return shelf
`,
        js: `
function mergeInto(shelf, extra) {
  const filled = shelf.length - extra.length;    //@ begin
  for (let j = 0; j < extra.length; j++) {
    shelf[filled + j] = extra[j];                //@ lay
  }
  shelf.sort((a, b) => a - b);                   //@ sort
  return shelf;
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] mergeInto(int[] shelf, int[] extra) {
    int filled = shelf.length - extra.length;    //@ begin
    for (int j = 0; j < extra.length; j++) {
      shelf[filled + j] = extra[j];              //@ lay
    }
    Arrays.sort(shelf);                          //@ sort
    return shelf;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int>& mergeInto(vector<int>& shelf, const vector<int>& extra) {
  int filled = shelf.size() - extra.size();      //@ begin
  for (size_t j = 0; j < extra.size(); j++) {
    shelf[filled + j] = extra[j];                //@ lay
  }
  sort(shelf.begin(), shelf.end());              //@ sort
  return shelf;
}
`,
      },
    },
    {
      id: 'copy-and-merge',
      name: 'Take the old files down, merge from the front',
      time: 'O(n)', space: 'O(n)',
      cost: 'Copying takes one step for each old file, and then every place is written once. The copy is as long as the filled part.',
      idea: ['Written from the front, the shelf would lose files that nobody has read yet. So first copy the old files into a list of their own, `old`.', 'Then put one finger on the front of `old` and one on the front of `extra`. Compare the two, write the smaller file to the next place and move its finger. When one list is used up, the rest comes from the other.'],
      right: 'Both lists rise, so each finger holds the smallest file that is left in its list. The smaller of the two is therefore the smallest of all that are left, and the next place is the one for it. The files are read from `old` and `extra` only, so it does no harm that the shelf is written over.',
      use: 'The step from which merge sort is built. Good when a copy is no problem, or when the result goes into a new list anyway.',
      views: { shelf: { type: 'row', label: 'shelf' }, old: { type: 'row', label: 'old: a copy of the files' }, extra: { type: 'row', label: 'extra' } },
      *steps({ shelf, extra }) {
        const n = shelf.length, old = shelf.slice(0, n - extra.length)
        let i = 0, j = 0
        yield { at: 'copy', say: old.length ? `Copy the ${files(old.length)} that ${old.length === 1 ? 'stands' : 'stand'} on the shelf. Now every place may be written over.` : 'There is no old file, so the copy is empty.', vars: { i, j }, shelf: { cells: shelf, tone: { gone: range(0, n) } }, old: { cells: old, at: { i } }, extra: { cells: extra, at: { j } } }
        for (let place = 0; place < n; place++) {
          const fromExtra = i === old.length || (j < extra.length && extra[j] < old[i])
          const both = i < old.length && j < extra.length, a = old[i], b = extra[j], x = fromExtra ? b : a
          shelf[place] = x
          yield {
            at: fromExtra ? 'extra' : 'old',
            say: !both ? `Only ${fromExtra ? '`extra`' : '`old`'} has files left. The ${x} goes to place ${place}.` : a === b ? `${a} and ${b} are equal. Take the old one first, to place ${place}.` : `${x} is smaller than ${fromExtra ? a : b}, so it goes to place ${place}.`,
            vars: { place, i, j },
            shelf: { cells: shelf, at: { place }, tone: { kept: range(0, place), good: [place], gone: range(place + 1, n) } },
            old: { cells: old, at: { i }, tone: { gone: range(0, i), ...(fromExtra ? { pair: i < old.length ? [i] : [] } : { good: [i] }) } },
            extra: { cells: extra, at: { j }, tone: { gone: range(0, j), ...(fromExtra ? { good: [j] } : { pair: j < extra.length ? [j] : [] }) } },
          }
          if (fromExtra) j++
          else i++
        }
        yield { at: 'end', say: 'Every place is written, and both lists are used up.', vars: { i, j }, shelf: { cells: shelf, tone: { good: range(0, n) } }, old: { cells: old, tone: { gone: range(0, old.length) } }, extra: { cells: extra, tone: { gone: range(0, extra.length) } } }
        return shelf
      },
      code: {
        python: `
def merge_into(shelf, extra):
    old = shelf[:len(shelf) - len(extra)]                 #@ copy
    i = j = 0
    for place in range(len(shelf)):
        if i == len(old) or (j < len(extra) and extra[j] < old[i]):
            shelf[place] = extra[j]                       #@ extra
            j += 1                                        #@ extra
        else:
            shelf[place] = old[i]                         #@ old
            i += 1                                        #@ old
    return shelf                                          #@ end
`,
        js: `
function mergeInto(shelf, extra) {
  const old = shelf.slice(0, shelf.length - extra.length);    //@ copy
  let i = 0, j = 0;
  for (let place = 0; place < shelf.length; place++) {
    if (i === old.length || (j < extra.length && extra[j] < old[i])) {
      shelf[place] = extra[j];                                //@ extra
      j++;                                                    //@ extra
    } else {
      shelf[place] = old[i];                                  //@ old
      i++;                                                    //@ old
    }
  }
  return shelf;                                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] mergeInto(int[] shelf, int[] extra) {
    int[] old = Arrays.copyOf(shelf, shelf.length - extra.length);  //@ copy
    int i = 0, j = 0;
    for (int place = 0; place < shelf.length; place++) {
      if (i == old.length || (j < extra.length && extra[j] < old[i])) {
        shelf[place] = extra[j];                              //@ extra
        j++;                                                  //@ extra
      } else {
        shelf[place] = old[i];                                //@ old
        i++;                                                  //@ old
      }
    }
    return shelf;                                             //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int>& mergeInto(vector<int>& shelf, const vector<int>& extra) {
  vector<int> old(shelf.begin(), shelf.end() - extra.size());  //@ copy
  size_t i = 0, j = 0;
  for (size_t place = 0; place < shelf.size(); place++) {
    if (i == old.size() || (j < extra.size() && extra[j] < old[i])) {
      shelf[place] = extra[j];                                //@ extra
      j++;                                                    //@ extra
    } else {
      shelf[place] = old[i];                                  //@ old
      i++;                                                    //@ old
    }
  }
  return shelf;                                               //@ end
}
`,
      },
    },
    {
      id: 'from-the-back',
      name: 'Fill the free room from the back',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each step writes one place, at most n of them. Apart from three places to remember, nothing is stored.',
      idea: ['The free room is at the end, and there the largest files belong. So go from the back to the front.', 'Compare the last old file with the last extra one. The larger one goes to the last place that is not finished, and its finger moves one step to the left.', 'As soon as the box is empty you may stop. What is left of the old files stands in order at the front already.'],
      right: 'The largest file that is left is always the last one of `shelf` or of `extra`, because both rise. And nothing that is still needed gets written over: behind the last unread old file, up to and including the place that is written next, there is exactly one place for each extra file that is left. While one of them waits, the place is free or its file has been moved.',
      use: 'Whenever the room at the end is there. The same view from the back helps when a list grows in place, for example when each space of a text becomes several letters.',
      views: { shelf: { type: 'row', label: 'shelf' }, extra: { type: 'row', label: 'extra' } },
      *steps({ shelf, extra }) {
        const n = shelf.length
        let i = n - extra.length - 1, j = extra.length - 1, place = n - 1
        const pointers = () => ({ i: i < 0 ? null : i, place: place < 0 ? null : place })
        yield { at: 'begin', say: `${i < 0 ? 'There is no old file.' : `i stands on the last old file, the ${shelf[i]}.`} ${j < 0 ? 'The box is empty.' : `j stands on the last extra one, the ${extra[j]}.`} The larger of the two belongs at the very end, place ${place}.`, vars: { i, j, place }, shelf: { cells: shelf, at: pointers(), tone: { gone: range(i + 1, n) } }, extra: { cells: extra, at: { j: j < 0 ? null : j } } }
        while (j >= 0) {
          const a = shelf[i], b = extra[j], old = i >= 0 && a > b, x = old ? a : b
          shelf[place] = x
          yield {
            at: old ? 'old' : 'extra',
            say: i < 0 ? `No old file is left, so the ${b} from the box goes to place ${place}.` : old ? `${a} is larger than ${b}. Move the old file from place ${i} to place ${place}, its own place is free now.` : `${b} ${a === b ? 'and' : 'is larger than'} ${a}${a === b ? ' are equal. Take the one from the box, it goes' : ', so it goes'} to place ${place}.`,
            vars: { i, j, place },
            shelf: { cells: shelf, at: pointers(), tone: { gone: range(old ? i : i + 1, place), good: [place], kept: range(place + 1, n), ...(old || i < 0 ? {} : { pair: [i] }) } },
            extra: { cells: extra, at: { j }, tone: { gone: range(j + 1, extra.length), [old ? 'pair' : 'good']: [j] } },
          }
          if (old) i--
          else j--
          place--
        }
        yield { at: 'end', say: place >= 0 ? `The box is empty. The first ${place === 0 ? 'place holds' : `${place + 1} places hold`} old files that never had to move. Done.` : 'The box is empty, and every place is filled. Done.', vars: { i, j, place }, shelf: { cells: shelf, tone: { good: range(0, n) } }, extra: { cells: extra, tone: { gone: range(0, extra.length) } } }
        return shelf
      },
      code: {
        python: `
def merge_into(shelf, extra):
    i = len(shelf) - len(extra) - 1                       #@ begin
    j = len(extra) - 1                                    #@ begin
    place = len(shelf) - 1                                #@ begin
    while j >= 0:
        if i >= 0 and shelf[i] > extra[j]:
            shelf[place] = shelf[i]                       #@ old
            i -= 1                                        #@ old
        else:
            shelf[place] = extra[j]                       #@ extra
            j -= 1                                        #@ extra
        place -= 1
    return shelf                                          #@ end
`,
        js: `
function mergeInto(shelf, extra) {
  let i = shelf.length - extra.length - 1;           //@ begin
  let j = extra.length - 1;                          //@ begin
  let place = shelf.length - 1;                      //@ begin
  while (j >= 0) {
    if (i >= 0 && shelf[i] > extra[j]) {
      shelf[place] = shelf[i];                       //@ old
      i--;                                           //@ old
    } else {
      shelf[place] = extra[j];                       //@ extra
      j--;                                           //@ extra
    }
    place--;
  }
  return shelf;                                      //@ end
}
`,
        java: `
class Solution {
  static int[] mergeInto(int[] shelf, int[] extra) {
    int i = shelf.length - extra.length - 1;         //@ begin
    int j = extra.length - 1;                        //@ begin
    int place = shelf.length - 1;                    //@ begin
    while (j >= 0) {
      if (i >= 0 && shelf[i] > extra[j]) {
        shelf[place] = shelf[i];                     //@ old
        i--;                                         //@ old
      } else {
        shelf[place] = extra[j];                     //@ extra
        j--;                                         //@ extra
      }
      place--;
    }
    return shelf;                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int>& mergeInto(vector<int>& shelf, const vector<int>& extra) {
  int n = shelf.size(), m = extra.size();
  int i = n - m - 1, j = m - 1, place = n - 1;       //@ begin
  while (j >= 0) {
    if (i >= 0 && shelf[i] > extra[j]) {
      shelf[place] = shelf[i];                       //@ old
      i--;                                           //@ old
    } else {
      shelf[place] = extra[j];                       //@ extra
      j--;                                           //@ extra
    }
    place--;
  }
  return shelf;                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Merges from the front and writes over files not yet read',
      js: `
function mergeInto(shelf, extra) {
  let i = 0, j = 0;
  const filled = shelf.length - extra.length;
  for (let place = 0; place < shelf.length; place++) {
    if (i >= filled || (j < extra.length && extra[j] < shelf[i])) shelf[place] = extra[j++];
    else shelf[place] = shelf[i++];
  }
  return shelf;
}
`,
    },
    {
      name: 'Stops when the old files are used up',
      js: `
function mergeInto(shelf, extra) {
  let i = shelf.length - extra.length - 1, j = extra.length - 1, place = shelf.length - 1;
  while (i >= 0 && j >= 0) {
    if (shelf[i] > extra[j]) shelf[place--] = shelf[i--];
    else shelf[place--] = extra[j--];
  }
  return shelf;
}
`,
    },
    {
      name: 'Takes the first 0 on the shelf for a free place',
      js: `
function mergeInto(shelf, extra) {
  if (!extra.length) return shelf;
  let i = shelf.indexOf(0) - 1, j = extra.length - 1, place = i + extra.length;
  while (j >= 0) {
    if (i >= 0 && shelf[i] > extra[j]) shelf[place--] = shelf[i--];
    else shelf[place--] = extra[j--];
  }
  return shelf;
}
`,
    },
    {
      name: 'Lays the extra files behind and leaves them there',
      js: `
function mergeInto(shelf, extra) {
  const filled = shelf.length - extra.length;
  for (let j = 0; j < extra.length; j++) shelf[filled + j] = extra[j];
  return shelf;
}
`,
    },
  ],
  mistakes: [
    { title: 'Writing from the front', text: 'The first place holds an old file. If an extra one is written there, the old one is gone before anybody has read it. Copy the old files first, or begin at the back, where the places are free.', wrong: 'Merges from the front and writes over files not yet read', shows: { shelf: [5, 0], extra: [2] } },
    { title: 'Leaving files in the box', text: 'The loop has to go on until the box is empty, not until one of the lists is. If the extra files are the smallest, they come last and still have to be put to the front.', wrong: 'Stops when the old files are used up', shows: { shelf: [8, 0, 0], extra: [3, 4] } },
    { title: 'Searching for the free room', text: 'A 0 can be the number of a file. Where the free room begins follows from the two lengths and must not be guessed from the values.', wrong: 'Takes the first 0 on the shelf for a free place', shows: { shelf: [0, 5, 0], extra: [3] } },
    { title: 'Forgetting to put them in order', text: 'Two sorted lists one behind the other are not one sorted list, unless the second begins where the first ends.', wrong: 'Lays the extra files behind and leaves them there', shows: { shelf: [6, 0], extra: [4] } },
  ],
  questions: [
    { q: 'Why does nothing get lost when writing from the back?', a: 'Count the places behind the last unread old file, up to and including the one that is written next. There is one for each extra file that still waits. As long as one waits, there is room, and when none waits, the loop ends.' },
    { q: 'What happens to old files that are smaller than all extra ones?', a: 'They are never touched. When the box is empty they stand at the front, in order, just where they belong. So no loop is needed for them.' },
    { q: 'What if there is no free room at the end?', a: 'Then the result needs a new list, or the shelf has to be made longer first. There are ways to merge two neighbouring parts in place, but they are slow or very long to write.' },
    { q: 'Which file comes first when two numbers are equal?', a: 'For plain numbers it makes no difference. If the files carry more than a number, taking the extra one first from the back keeps the old one in front of it.' },
  ],
  related: ['merge-sort', 'merge-two-sorted-linked-lists', 'squares-of-a-sorted-list', 'many-sorted-lists-into-one'],
}
