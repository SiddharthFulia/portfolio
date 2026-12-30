const span = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)

export default {
  rank: 103,
  title: 'Remove repeats from a sorted list',
  also: ['remove duplicates from sorted array', 'unique values in place', 'dedupe'],
  level: 'easy',
  tags: ['two pointers'],
  topics: ['arrays'],
  about: 'Keep every value of a sorted list exactly once, in the list itself, and return the shortened list.',

  task: [
    'A gate writes down the number of each visitor. In the evening the numbers are sorted, so all visits of one person stand side by side in `visits`.',
    'Shorten the list until every number is in it exactly once, still in rising order. Work in the list itself, without a second one, and return it.',
  ],
  call: {
    name: 'keepOnce',
    takes: { visits: { type: 'int[]', label: 'Visits in order', min: 0, max: 1000000, least: 0, upTo: 100000, most: 10 } },
    gives: 'int[]',
    valid: ({ visits }) => (visits.some((x, i) => i && x < visits[i - 1]) ? 'Visits: write the numbers in rising order.' : undefined),
  },
  examples: [
    { in: { visits: [2, 2, 2, 5, 7, 7, 9, 9] }, out: [2, 5, 7, 9], why: 'Four different visitors came. Number 5 came once and stays as well.' },
    { in: { visits: [0, 0, 1] }, out: [0, 1], why: '0 is a number like any other.' },
    { in: { visits: [3, 4, 8] }, out: [3, 4, 8], why: 'Nobody came twice, so the list stays as it is.' },
  ],
  limits: [
    { is: '0 to 100,000 visits', so: 'If every repeat moves the whole rest of the list, that adds up to billions of moves.' },
    { is: 'Each number between 0 and 1,000,000', so: 'What helps is not the range but the order: equal numbers are always neighbours.' },
  ],
  hints: [
    'The list is sorted. With which single number do you have to compare the next one to know whether it is new?',
    'The result is never longer than the part you have read. So there is room for it at the front of the same list.',
    'Let one place read on and on, and let another mark the end of the result. Copy a number there only if it differs from the last one kept.',
  ],
  asks: {
    views: { visits: { type: 'row', label: 'visits' } },
    *steps({ visits }) {
      const draw = (say, tone = {}, cells = visits) => ({ say, visits: { cells, tone } })
      yield draw('Eight visits, sorted by the number of the visitor. Equal numbers stand side by side.')
      yield draw('Number 2 came three times. One entry stays, two have to go.', { good: [0], bad: [1, 2] })
      yield draw('Number 5 came only once. It stays too: the question is who was there, not who came again.', { good: [3] })
      yield draw('Leaving gaps would not do. The list has to become shorter.', { good: [0, 3, 4, 6], bad: [1, 2, 5, 7] }, [2, '', '', 5, 7, '', 9, ''])
      yield draw('This is what to return: every number once, in the same order as before.', { good: [0, 1, 2, 3] }, [2, 5, 7, 9])
    },
  },
  cases: [
    { name: 'No visits', in: { visits: [] } },
    { name: 'One visit', in: { visits: [6] } },
    { name: 'Always the same', in: { visits: [4, 4, 4, 4, 4] } },
    { name: 'Zeros first', in: { visits: [0, 0, 0, 3, 3] } },
    { name: 'A single one at the end', in: { visits: [1, 1, 2, 2, 8] } },
    { name: 'Repeats at the end only', in: { visits: [1, 5, 6, 6, 6] } },
    { name: 'Smallest and largest number', in: { visits: [0, 1000000, 1000000] } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(0, 10)) => ({ visits: r.ints(n, 0, n > 10 ? n : r.pick([2, 5, 12])).sort((a, b) => a - b) }),
  worst: (n) => ({ visits: span(0, n).map((i) => i >> 1) }),

  approaches: [
    {
      id: 'delete-and-shift',
      name: 'Delete each repeat, move the rest up',
      time: 'O(n²)', space: 'O(1)',
      cost: 'One deletion moves everything that stands behind it. If every number comes twice, there are n / 2 deletions with up to n moves each.',
      idea: ['Compare each entry with the one before it. If they are equal, delete the entry: everything behind it moves one place to the left, and the list is one shorter.', 'A new entry now stands at the same place, so compare that one before you go on.'],
      right: 'In a sorted list a repeat always stands directly behind its equal. The walk goes on only when two neighbours differ, so everything it has passed is free of repeats. The first of each group is never deleted.',
      use: 'When the list is short, or when only very few repeats can occur.',
      views: { visits: { type: 'row', label: 'visits' } },
      *steps({ visits }) {
        let size = visits.length, i = 1
        const draw = (at, say, tone, where = { i }) => ({ at, say, vars: { i, size }, visits: { cells: visits, at: where, tone: { gone: span(size, visits.length), ...tone } } })
        yield draw('start', visits.length ? `The first entry, ${visits[0]}, stays in any case. Begin with the second one.` : 'The list is empty, so there is nothing to delete.', visits.length ? { good: [0] } : {}, {})
        while (i < size) {
          const x = visits[i]
          if (x !== visits[i - 1]) {
            yield draw('new', `${x} differs from ${visits[i - 1]} before it. It stays, go on.`, { kept: span(0, i), good: [i] })
            i++
            continue
          }
          for (let j = i; j < size - 1; j++) visits[j] = visits[j + 1]
          size--
          yield draw('delete', i < size ? `Place ${i} held a second ${x}. Delete it: ${size - i === 1 ? 'the entry behind it moves' : `the ${size - i} entries behind it move`} up, and now ${visits[i]} stands there.` : `Place ${i} held a second ${x}, and it was the last entry. Cut it off.`, { kept: span(0, i), pair: span(i, size) })
        }
        yield draw('end', `The walk is through. ${size} ${size === 1 ? 'entry is' : 'entries are'} left. Return them.`, { good: span(0, size) }, {})
        return visits.slice(0, size)
      },
      code: {
        python: `
def keep_once(visits):
    i = 1                                    #@ start
    while i < len(visits):
        if visits[i] != visits[i - 1]:       #@ new
            i += 1                           #@ new
        else:
            del visits[i]                    #@ delete
    return visits                            #@ end
`,
        js: `
function keepOnce(visits) {
  let i = 1;                                 //@ start
  while (i < visits.length) {
    if (visits[i] !== visits[i - 1]) i++;    //@ new
    else visits.splice(i, 1);                //@ delete
  }
  return visits;                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] keepOnce(int[] visits) {
    int size = visits.length, i = 1;               //@ start
    while (i < size) {
      if (visits[i] != visits[i - 1]) {            //@ new
        i++;                                       //@ new
      } else {
        for (int j = i; j < size - 1; j++) {       //@ delete
          visits[j] = visits[j + 1];               //@ delete
        }
        size--;                                    //@ delete
      }
    }
    return Arrays.copyOf(visits, size);            //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int>& keepOnce(vector<int>& visits) {
  size_t i = 1;                                    //@ start
  while (i < visits.size()) {
    if (visits[i] != visits[i - 1]) i++;           //@ new
    else visits.erase(visits.begin() + i);         //@ delete
  }
  return visits;                                   //@ end
}
`,
      },
    },
    {
      id: 'read-and-write',
      name: 'Read on, write only what is new',
      time: 'O(n)', space: 'O(1)',
      cost: 'Every entry is read once and written at most once. Cutting the list off at the end is one step in most languages. Java arrays cannot shrink, so there the result is copied.',
      idea: [
        'The finished part grows at the front of the list. `size` says how many entries it has, so its last one stands at `size − 1`.',
        'Read all entries one after the other. If an entry equals the last one of the finished part, pass over it. If it differs, write it to place `size` and count one more. At the end, cut off everything behind the finished part.',
      ],
      right: 'Because the list is sorted, an entry that was seen before must be equal to the last one kept: nothing larger has come since. So one comparison is enough to know whether it is new. Writing never destroys an entry that is still needed, because `size` is never ahead of the place that is read.',
      use: 'Whenever a list has to be cleared in one walk. With another comparison it keeps every value twice, or removes a certain value.',
      views: { visits: { type: 'row', label: 'visits' } },
      *steps({ visits }) {
        let size = 0
        const n = visits.length
        const draw = (at, say, read, tone) => ({ at, say, vars: read === undefined ? { size } : { read, size }, visits: { cells: visits, at: read === undefined ? {} : { read, size }, tone } })
        yield { at: 'start', say: n ? 'Nothing is kept yet, so the finished part has the size 0.' : 'The list is empty and stays empty.', vars: { size }, visits: { cells: visits } }
        for (let read = 0; read < n; read++) {
          const x = visits[read]
          if (size && x === visits[size - 1]) {
            yield draw('same', `${x} is the last one kept already. Pass over it, size stays ${size}.`, read, { kept: span(0, size - 1), pair: [size - 1], bad: [read], gone: span(size, read) })
            continue
          }
          const why = size ? `${x} differs from ${visits[size - 1]}, the last one kept` : `${x} is the first entry`
          visits[size] = x
          yield draw('write', `${why}. ${read === size ? `It stands at place ${size} already` : `Write it to place ${size}`}, and the finished part has ${size + 1}.`, read, { kept: span(0, size), good: [size], gone: span(size + 1, read + 1) })
          size++
        }
        yield draw('cut', size < n ? `Everything is read. Cut the list off behind place ${size - 1}, and ${size === 1 ? 'one entry is' : `${size} entries are`} left.` : 'Everything is read, and there is nothing to cut off.', undefined, { good: span(0, size), gone: span(size, n) })
        return visits.slice(0, size)
      },
      code: {
        python: `
def keep_once(visits):
    size = 0                                             #@ start
    for number in visits:
        if size == 0 or number != visits[size - 1]:      #@ same write
            visits[size] = number                        #@ write
            size += 1                                    #@ write
    del visits[size:]                                    #@ cut
    return visits                                        #@ cut
`,
        js: `
function keepOnce(visits) {
  let size = 0;                                          //@ start
  for (const number of visits) {
    if (size === 0 || number !== visits[size - 1]) {     //@ same write
      visits[size] = number;                             //@ write
      size++;                                            //@ write
    }
  }
  visits.length = size;                                  //@ cut
  return visits;                                         //@ cut
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] keepOnce(int[] visits) {
    int size = 0;                                        //@ start
    for (int number : visits) {
      if (size == 0 || number != visits[size - 1]) {     //@ same write
        visits[size] = number;                           //@ write
        size++;                                          //@ write
      }
    }
    return Arrays.copyOf(visits, size);                  //@ cut
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int>& keepOnce(vector<int>& visits) {
  int size = 0;                                          //@ start
  for (int number : visits) {
    if (size == 0 || number != visits[size - 1]) {       //@ same write
      visits[size] = number;                             //@ write
      size++;                                            //@ write
    }
  }
  visits.resize(size);                                   //@ cut
  return visits;                                         //@ cut
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Goes on after a deletion without looking again',
      js: `
function keepOnce(visits) {
  for (let i = 1; i < visits.length; i++) {
    if (visits[i] === visits[i - 1]) visits.splice(i, 1);
  }
  return visits;
}
`,
    },
    {
      name: 'Keeps only the numbers that came once',
      js: `
function keepOnce(visits) {
  return visits.filter((x, i) => x !== visits[i - 1] && x !== visits[i + 1]);
}
`,
    },
    {
      name: 'Forgets the last number',
      js: `
function keepOnce(visits) {
  const out = [];
  for (let i = 0; i < visits.length - 1; i++) {
    if (visits[i] !== visits[i + 1]) out.push(visits[i]);
  }
  return out;
}
`,
    },
    {
      name: 'Begins with 0 as the last number kept',
      js: `
function keepOnce(visits) {
  let last = 0, size = 0;
  for (const x of visits) {
    if (x !== last) visits[size++] = x;
    last = x;
  }
  visits.length = size;
  return visits;
}
`,
    },
  ],
  mistakes: [
    { title: 'Stepping on right after a deletion', text: 'The entry behind the deleted one moves up to the same place. If the walk goes on, it is never compared, and of three equal numbers two are left.', wrong: 'Goes on after a deletion without looking again', shows: { visits: [6, 6, 6] } },
    { title: 'Removing the whole group', text: 'Every number has to stay once, also one that came several times. Do not remove a number because it has an equal neighbour, but only if its equal has been kept already.', wrong: 'Keeps only the numbers that came once', shows: { visits: [4, 4, 9] } },
    { title: 'Losing the end', text: 'Whoever writes a number down when the next one is different never writes the last one, because nothing comes after it. Comparing with the entry before avoids this.', wrong: 'Forgets the last number', shows: { visits: [1, 1, 2] } },
    { title: 'A start value that can occur', text: 'A variable for the last number kept needs a first value. If that is 0 and the list begins with 0, the zero is taken for a repeat. Ask whether anything was kept instead.', wrong: 'Begins with 0 as the last number kept', shows: { visits: [0, 0, 7] } },
  ],
  questions: [
    { q: 'What do I do if the list is not sorted?', a: 'Then equal numbers may stand far apart, and one comparison no longer proves anything. Either sort first, or keep the numbers seen in a hash set. The set needs extra memory but keeps the original order.' },
    { q: 'How do I keep every number at most twice?', a: 'Compare with the entry two places back in the finished part: write the number if `size` is less than 2 or if it differs from `visits[size − 2]`. The rest of the loop stays as it is.' },
    { q: 'Why compare with the last one kept and not with the entry before?', a: 'In this task both work. The last one kept is the safer habit, because the entries in front of the reading place may already be overwritten, and because it still works when the rule for keeping changes.' },
    { q: 'What if there are only a few different numbers in a very long list?', a: 'Then you can jump. From the first of a group, find the first larger number by binary search and go on there. With k different numbers that takes about k · log n steps and does not read the whole list.' },
  ],
  related: ['move-zeros-to-the-end'],
}
