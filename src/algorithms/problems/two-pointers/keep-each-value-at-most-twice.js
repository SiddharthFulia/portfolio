const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const copies = (n) => (n === 1 ? '1 copy' : `${n} copies`)

export default {
  rank: 3004,
  title: 'Keep each value at most twice',
  also: ['remove duplicates but allow two', 'at most two copies in a sorted array', 'limit repeats in place'],
  level: 'medium',
  sections: ['arrays'],
  parts: { 'two-pointers': 'in-place', arrays: 'rearrange-in-place' },
  tags: ['two pointers'],
  topics: ['arrays'],
  about: 'Shorten a sorted list in place until no number is in it more than two times, in a single walk.',

  task: [
    'A small library gets boxes of books from people who move house. Every title has a number, and `books` holds these numbers in rising order, so copies of one title stand side by side.',
    'The shelf has room for two copies of each title. Shorten the list until no number is in it more than twice, still in rising order. Work in the list itself, without a second one, and return what is left.',
    'An empty list stays empty.',
  ],
  call: {
    name: 'keepTwo',
    takes: { books: { type: 'int[]', label: 'Books in order', min: 1, max: 1000000000, least: 0, upTo: 200000, most: 10 } },
    gives: 'int[]',
    valid: ({ books }) => (books.some((x, i) => i && x < books[i - 1]) ? 'Books: write the numbers in rising order.' : undefined),
  },
  examples: [
    { in: { books: [3, 3, 3, 5, 5, 8, 8, 8, 8] }, out: [3, 3, 5, 5, 8, 8], why: 'One copy of 3 and two copies of 8 are too many. Number 5 is there exactly twice, so both stay.' },
    { in: { books: [1, 4, 4, 6] }, out: [1, 4, 4, 6], why: 'No title comes more than twice, so nothing has to go.' },
    { in: { books: [7, 7, 7] }, out: [7, 7], why: 'Two of the three copies stay, not none of them.' },
  ],
  limits: [
    { is: '0 to 200,000 books', so: 'Taking out one book and moving up all that stand behind it can add up to 20 billion moves.' },
    { is: 'Each number between 1 and 1,000,000,000', so: 'A counter for every possible number would need a billion places. The order makes counters unnecessary.' },
  ],
  hints: [
    'The result is never longer than the part you have read. Where in the same list is there room for it?',
    'Let one place read through the list and another one mark the end of the result. When may the book you read join the result?',
    'The result is sorted too. Look at its last entry but one: what does it tell you about the last one, if it equals the new book?',
  ],
  asks: {
    views: { books: { type: 'row', label: 'books' } },
    *steps({ books }) {
      const draw = (say, tone = {}, cells = books) => ({ say, books: { cells, tone } })
      yield draw('Nine books, sorted by their number. Copies of one title stand side by side.')
      yield draw('Title 3 is there three times. Two copies may stay, one has to go.', { good: [0, 1], bad: [2] })
      yield draw('Title 5 is there exactly twice. That is allowed, both stay.', { good: [3, 4] })
      yield draw('Title 8 is there four times. Here two have to go.', { good: [5, 6], bad: [7, 8] })
      yield draw('Gaps in the list do not count as done. The books that stay have to move together.', { good: [0, 1, 3, 4, 5, 6], bad: [2, 7, 8] }, [3, 3, '', 5, 5, 8, 8, '', ''])
      yield draw('This is what to return: six books, still in rising order.', { good: range(0, 6) }, [3, 3, 5, 5, 8, 8])
    },
  },
  hidden: [
    { name: 'No books', in: { books: [] }, breaks: 'Code that puts the first two entries on the shelf without looking whether there are any.', catches: ['Takes the first two without looking'] },
    { name: 'One book', in: { books: [7] }, breaks: 'The same once more: the first entry exists, but a second one does not.', catches: ['Takes the first two without looking'] },
    { name: 'Five copies of one title', in: { books: [6, 6, 6, 6, 6] }, breaks: 'Deleting a book and stepping on at once. The next copy has moved up to this very place and is never looked at.', catches: ['Steps on after a deletion'] },
    { name: 'A pair behind three copies', in: { books: [4, 4, 4, 9, 9] }, breaks: 'Comparing with the entry two places before the one you read. The first 9 has been copied there already, so the second 9 looks like a third one.', catches: ['Compares with the list instead of the result'] },
    { name: 'Nothing but pairs', in: { books: [1, 1, 2, 2, 3, 3] }, breaks: 'A counter for repeats that is not set back when a new title begins. From the second pair on it is too high.', catches: ['Never sets the counter back'] },
    { name: 'Too many copies at the end', in: { books: [2, 4, 9, 9, 9] }, breaks: 'Throwing out a title altogether because it comes too often. Two copies of 9 have to stay.', catches: ['Throws out the whole title'] },
    { name: 'Smallest and largest number', in: { books: [1, 1, 1, 1000000000, 1000000000, 1000000000] }, breaks: 'Java code that compares Integer objects with ==. From 128 on, two equal numbers are usually two different objects.', catches: ['Compares with the list instead of the result'] },
    { name: 'Largest size, one title', size: 200000, make: (r, n) => ({ books: Array(n).fill(1000000000) }), want: () => [1000000000, 1000000000], breaks: 'Closing the gap after every deletion: 199,998 times everything behind it moves up, about 20 billion moves.', catches: ['delete-the-third', 'Throws out the whole title'] },
    { name: 'Largest size, all different', size: 200000, make: (r, n) => ({ books: range(1, n + 1) }), want: ({ books }) => books, breaks: 'Searching the result for copies of every new book. It grows to 200,000 entries here, and nothing ever leaves.' },
    { name: 'Long list, three of each', size: 20000, make: 'worst', breaks: 'Comparing with an entry that has been overwritten. Here every title has one copy too many, so that goes wrong all along the list.', catches: ['Compares with the list instead of the result'] },
    { name: 'Largest size, mixed', size: 200000, make: 'random', breaks: 'Deleting book by book. About ten copies of each title are there, so some 160,000 books have to go, and each one moves the rest.', catches: ['delete-the-third', 'Never sets the counter back', 'Throws out the whole title'] },
  ],
  random: (r, n = r.int(0, 9)) => ({ books: r.ints(n, 1, n > 9 ? Math.ceil(n / 10) : r.pick([2, 3, 5])).sort((a, b) => a - b) }),
  worst: (n) => ({ books: range(0, n).map((i) => Math.floor(i / 3) + 1) }),

  approaches: [
    {
      id: 'delete-the-third',
      name: 'Delete every third copy, close the gap',
      time: 'O(n²)', space: 'O(1)',
      cost: 'A deletion moves every book behind it by one place. If all n books are the same title, that happens n − 2 times, and the moves add up to about n² / 2.',
      idea: [
        'Begin at the third book and compare it with the one two places before. If both are the same title, a third copy has been found, because everything between them is the same title too.',
        'Take it out, and all books behind it move up by one. Now another book stands at this place, so look at the same place again before you go on.',
      ],
      right: 'Everything to the left of the current place has been checked, and no three equal books stand there. A book only joins that part when it differs from the one two places before, so a third copy can never slip in. A deletion always takes a third copy, so two of each title stay.',
      use: 'For a short list, or when you know that hardly any book has to go.',
      views: { books: { type: 'row', label: 'books' } },
      *steps({ books }) {
        let size = books.length, i = 2
        const draw = (at, say, tone, where = { i }) => ({ at, say, vars: { i, size }, books: { cells: books, at: where, tone: { gone: range(size, books.length), ...tone } } })
        yield draw('start', size > 2 ? 'The first two books can stay in any case. Begin with the third one.' : `With ${copies(size).replace('copy', 'book').replace('copies', 'books')} there can be no third copy.`, { kept: range(0, Math.min(2, size)) }, size > 2 ? { i } : {})
        while (i < size) {
          const x = books[i]
          if (x === books[i - 2]) {
            for (let j = i; j < size - 1; j++) books[j] = books[j + 1]
            size--
            yield draw('delete', i < size ? `A third ${x} stood here. Take it out: ${size - i === 1 ? 'the book behind it moves' : `the ${size - i} books behind it move`} up, and now ${books[i]} is in this place.` : `The last book was a third ${x}. Take it out, nothing has to move.`, { kept: range(0, i), now: i < size ? [i] : [] }, i < size ? { i } : {})
          } else {
            yield draw('stays', `${x} is not the same title as ${books[i - 2]} two places before. It stays.`, { kept: range(0, i), pair: [i - 2], good: [i] })
            i++
          }
        }
        yield draw('end', `No place is left to look at. ${size === 1 ? '1 book stays' : `${size} books stay`}.`, { good: range(0, size) }, {})
        return books.slice(0, size)
      },
      code: {
        python: `
def keep_two(books):
    i = 2                              #@ start
    while i < len(books):
        if books[i] == books[i - 2]:
            del books[i]               #@ delete
        else:
            i += 1                     #@ stays
    return books                       #@ end
`,
        js: `
function keepTwo(books) {
  let i = 2;                           //@ start
  while (i < books.length) {
    if (books[i] === books[i - 2]) {
      books.splice(i, 1);              //@ delete
    } else {
      i++;                             //@ stays
    }
  }
  return books;                        //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] keepTwo(int[] books) {
    int size = books.length, i = 2;              //@ start
    while (i < size) {
      if (books[i] == books[i - 2]) {
        for (int j = i; j < size - 1; j++) {     //@ delete
          books[j] = books[j + 1];               //@ delete
        }
        size--;                                  //@ delete
      } else {
        i++;                                     //@ stays
      }
    }
    return Arrays.copyOf(books, size);           //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int>& keepTwo(vector<int>& books) {
  size_t i = 2;                          //@ start
  while (i < books.size()) {
    if (books[i] == books[i - 2]) {
      books.erase(books.begin() + i);    //@ delete
    } else {
      i++;                               //@ stays
    }
  }
  return books;                          //@ end
}
`,
      },
    },
    {
      id: 'measure-the-runs',
      name: 'Measure each run, write it again shorter',
      time: 'O(n)', space: 'O(1)',
      cost: 'The end of a run is found by reading each book once. After that at most two books are written for each run, so there are never more writes than reads.',
      idea: [
        'Do not take books out one by one. Look at a whole run of equal books at once: where does it begin, where does the next title begin?',
        'A run of any length leaves one or two copies. Write them at the front of the list, directly behind what has been written before, and go on with the next title.',
      ],
      right: 'The list is sorted, so all copies of a title form one run, and each title is handled exactly once. At the front at most as many books are written as have been read, so the writing never reaches a book that is still to be read.',
      use: 'When you also want to know how often each title was there, or when the number of copies that may stay differs from title to title.',
      views: { books: { type: 'row', label: 'books' } },
      *steps({ books }) {
        const n = books.length
        let write = 0, start = 0
        yield { at: 'begin', say: n ? 'The shelf will grow at the front of the list. Nothing is on it yet.' : 'There are no books.', vars: { write, start }, books: { cells: books, at: n ? { write } : {} } }
        while (start < n) {
          const value = books[start]
          let end = start
          while (end < n && books[end] === value) end++
          const stay = Math.min(2, end - start)
          yield { at: 'run', say: `${start ? 'Next comes' : 'First comes'} title ${value} with ${copies(end - start)}. ${end - start > 2 ? 'Two of them may stay.' : end - start === 2 ? 'Both may stay.' : 'It stays.'}`, vars: { write, start, end }, books: { cells: books, at: { write }, span: { run: [start, end - 1] }, tone: { kept: range(0, write), gone: range(write, start), pair: range(start, end) } } }
          for (let copy = 0; copy < stay; copy++) books[write + copy] = value
          const moved = write < start
          write += stay
          start = end
          yield { at: 'write', say: moved ? `Write ${value} ${stay === 1 ? 'once' : 'twice'} behind the shelf so far. It has ${write} books now.` : `The shelf ends right here, so ${stay === 1 ? 'the book is' : 'the two are'} in place already. It has ${write} ${write === 1 ? 'book' : 'books'} now.`, vars: { write, start, end }, books: { cells: books, at: write < n ? { write } : {}, span: { shelf: [0, write - 1] }, tone: { kept: range(0, write - stay), good: range(write - stay, write), gone: range(write, start) } } }
        }
        yield { at: 'end', say: n ? `All titles are done. Cut the list off behind the ${write === 1 ? 'one book' : `${write} books`} on the shelf.` : 'So there is nothing to return but an empty list.', vars: { write }, books: { cells: books, tone: { good: range(0, write), gone: range(write, n) } } }
        return books.slice(0, write)
      },
      code: {
        python: `
def keep_two(books):
    write = start = 0                                       #@ begin
    while start < len(books):
        value, end = books[start], start                    #@ run
        while end < len(books) and books[end] == value:     #@ run
            end += 1                                        #@ run
        for _ in range(min(2, end - start)):
            books[write] = value                            #@ write
            write += 1                                      #@ write
        start = end                                         #@ write
    del books[write:]                                       #@ end
    return books                                            #@ end
`,
        js: `
function keepTwo(books) {
  let write = 0, start = 0;                                     //@ begin
  while (start < books.length) {
    const value = books[start];                                 //@ run
    let end = start;                                            //@ run
    while (end < books.length && books[end] === value) end++;   //@ run
    const stay = Math.min(2, end - start);
    for (let copy = 0; copy < stay; copy++) {
      books[write] = value;                                     //@ write
      write++;                                                  //@ write
    }
    start = end;                                                //@ write
  }
  books.length = write;                                         //@ end
  return books;                                                 //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] keepTwo(int[] books) {
    int write = 0, start = 0;                                     //@ begin
    while (start < books.length) {
      int value = books[start], end = start;                      //@ run
      while (end < books.length && books[end] == value) end++;    //@ run
      int stay = Math.min(2, end - start);
      for (int copy = 0; copy < stay; copy++) {
        books[write] = value;                                     //@ write
        write++;                                                  //@ write
      }
      start = end;                                                //@ write
    }
    return Arrays.copyOf(books, write);                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int>& keepTwo(vector<int>& books) {
  size_t write = 0, start = 0;                                  //@ begin
  while (start < books.size()) {
    int value = books[start];                                   //@ run
    size_t end = start;                                         //@ run
    while (end < books.size() && books[end] == value) end++;    //@ run
    size_t stay = min<size_t>(2, end - start);
    for (size_t copy = 0; copy < stay; copy++) {
      books[write] = value;                                     //@ write
      write++;                                                  //@ write
    }
    start = end;                                                //@ write
  }
  books.resize(write);                                          //@ end
  return books;                                                 //@ end
}
`,
      },
    },
    {
      id: 'two-back',
      name: 'Ask the last but one on the shelf',
      time: 'O(n)', space: 'O(1)',
      cost: 'One comparison for each of the n books and at most one copy. There is no inner loop and no counter.',
      idea: [
        'Counting is not needed. The shelf at the front is sorted, so if its last entry but one is the same title as the new book, the last entry is too. Then two copies are there.',
        'So `read` goes through the list, and `write` marks the first free place behind the shelf. Compare `books[read]` with `books[write - 2]`. If they differ, or if the shelf has fewer than two books, the new one joins. Otherwise pass over it.',
      ],
      right: 'If the entry two before the end equals the new book, the one between them lies between two equal numbers in a sorted row, so it is equal as well, and the shelf is full for this title. If it differs, at most one copy is there. So a book is passed over exactly when two copies stand already. `write` is never ahead of `read`, so no unread book is lost.',
      use: 'The usual choice. With `write - k` in place of `write - 2` it keeps k copies of each value.',
      views: { books: { type: 'row', label: 'books' } },
      *steps({ books }) {
        const n = books.length
        let write = 0
        const draw = (at, say, read, tone, shown = { read, write }) => ({ at, say, vars: { read, write }, books: { cells: books, at: Object.fromEntries(Object.entries(shown).filter(([, i]) => i < n)), span: write ? { shelf: [0, write - 1] } : {}, tone } })
        yield { at: 'begin', say: n ? 'The shelf will grow at the front of the same list. Its first free place is the very first one.' : 'There are no books.', vars: { write }, books: { cells: books, at: n ? { write } : {} } }
        for (let read = 0; read < n; read++) {
          const x = books[read]
          if (write < 2) {
            books[write] = x
            write++
            yield draw(['look', 'keep'], `The shelf has ${write === 1 ? 'no book' : 'only one book'} yet, so this ${x} stays whatever it is.`, read, { good: [write - 1] })
          } else if (x !== books[write - 2]) {
            const asked = books[write - 2], last = books[write - 1]
            books[write] = x
            write++
            yield draw(['look', 'keep'], `Two before the end of the shelf stands ${asked}, not ${x}. ${last === x ? `So one ${x} is there at most, and this one joins.` : `So this ${x} may join.`}`, read, { pair: [write - 3], good: [write - 1], gone: range(write, read + 1) })
          } else {
            yield draw('look', `Two before the end of the shelf stands ${x} as well. Then both last ones are ${x}, and this copy is one too many.`, read, { pair: [write - 2, write - 1], bad: [read], gone: range(write, read) })
          }
        }
        yield { at: 'end', say: n ? `Every book is read. Cut the list off behind the ${write === 1 ? 'one book' : `${write} books`} on the shelf.` : 'So the shelf stays empty.', vars: { write }, books: { cells: books, tone: { good: range(0, write), gone: range(write, n) } } }
        return books.slice(0, write)
      },
      code: {
        python: `
def keep_two(books):
    write = 0                                          #@ begin
    for read in range(len(books)):
        if write < 2 or books[read] != books[write - 2]:   #@ look
            books[write] = books[read]                 #@ keep
            write += 1                                 #@ keep
    del books[write:]                                  #@ end
    return books                                       #@ end
`,
        js: `
function keepTwo(books) {
  let write = 0;                                             //@ begin
  for (let read = 0; read < books.length; read++) {
    if (write < 2 || books[read] !== books[write - 2]) {     //@ look
      books[write] = books[read];                            //@ keep
      write++;                                               //@ keep
    }
  }
  books.length = write;                                      //@ end
  return books;                                              //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] keepTwo(int[] books) {
    int write = 0;                                           //@ begin
    for (int read = 0; read < books.length; read++) {
      if (write < 2 || books[read] != books[write - 2]) {    //@ look
        books[write] = books[read];                          //@ keep
        write++;                                             //@ keep
      }
    }
    return Arrays.copyOf(books, write);                      //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int>& keepTwo(vector<int>& books) {
  size_t write = 0;                                          //@ begin
  for (size_t read = 0; read < books.size(); read++) {
    if (write < 2 || books[read] != books[write - 2]) {      //@ look
      books[write] = books[read];                            //@ keep
      write++;                                               //@ keep
    }
  }
  books.resize(write);                                       //@ end
  return books;                                              //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares with the list instead of the result',
      js: `
function keepTwo(books) {
  let write = Math.min(2, books.length);
  for (let read = 2; read < books.length; read++) {
    if (books[read] !== books[read - 2]) {
      books[write] = books[read];
      write++;
    }
  }
  books.length = write;
  return books;
}
`,
    },
    {
      name: 'Steps on after a deletion',
      js: `
function keepTwo(books) {
  for (let i = 2; i < books.length; i++) {
    if (books[i] === books[i - 2]) books.splice(i, 1);
  }
  return books;
}
`,
    },
    {
      name: 'Never sets the counter back',
      js: `
function keepTwo(books) {
  let write = 0, same = 1;
  for (let read = 0; read < books.length; read++) {
    const repeat = write > 0 && books[read] === books[write - 1];
    if (repeat) same++;
    if (!repeat || same <= 2) {
      books[write] = books[read];
      write++;
    }
  }
  books.length = write;
  return books;
}
`,
    },
    {
      name: 'Throws out the whole title',
      js: `
function keepTwo(books) {
  const count = new Map();
  for (const book of books) count.set(book, (count.get(book) ?? 0) + 1);
  return books.filter((book) => count.get(book) <= 2);
}
`,
    },
    {
      name: 'Takes the first two without looking',
      js: `
function keepTwo(books) {
  const shelf = [books[0], books[1]];
  for (let read = 2; read < books.length; read++) {
    if (books[read] !== shelf[shelf.length - 2]) shelf.push(books[read]);
  }
  return shelf;
}
`,
    },
  ],
  mistakes: [
    { title: 'Comparing with the wrong “two before”', text: 'As soon as one book has been passed over, the front of the list has changed. `books[read - 2]` may hold a copy that was just written there. Count back from the end of the result: `books[write - 2]`.', wrong: 'Compares with the list instead of the result', shows: { books: [4, 4, 4, 9, 9] } },
    { title: 'Going on after a deletion', text: 'When a book is taken out, the next one moves to its place. A loop that steps on anyway jumps over it, so four equal books leave three. Step on only when nothing was deleted.', wrong: 'Steps on after a deletion', shows: { books: [4, 4, 4, 4] } },
    { title: 'A counter that runs on', text: 'If you count repeats, the counter belongs to one title. It has to go back to 1 when the title changes, or the second pair in the list loses a book.', wrong: 'Never sets the counter back', shows: { books: [1, 1, 2, 2] } },
    { title: 'Two free places that do not exist', text: 'The first two books always stay, but the list may have only one book or none. `write < 2` in the condition takes care of that, without a case of its own.', wrong: 'Takes the first two without looking', shows: { books: [5] } },
  ],
  questions: [
    { q: 'How do I keep each value at most k times?', a: 'Put k in the place of both twos: a value stays when `write < k` or when it differs from `books[write - k]`. The reason is the same: in a sorted row, if the entry k back is equal, all k are.' },
    { q: 'Why is one comparison enough?', a: 'Because the order does the counting. Two equal numbers in a sorted list have only equal numbers between them, so the last but one speaks for the last one too.' },
    { q: 'What if the list is not sorted?', a: 'Then copies can lie far apart, and looking two back says nothing. Keep a map with a count for each value, and let a value pass while its count is below two. That needs O(n) memory and keeps the order.' },
    { q: 'Can writing destroy a number that has not been read?', a: 'No. In every round `read` moves by one, and `write` by one or not at all. So `write` is never ahead, and it only writes to places that have been read.' },
  ],
  related: ['remove-repeats-from-a-sorted-list', 'remove-runs-of-k-equal-letters', 'move-zeros-to-the-end'],
}
