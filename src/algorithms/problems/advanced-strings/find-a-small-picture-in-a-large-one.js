const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const some = (n, one, more) => (n === 1 ? `1 ${one}` : `${n} ${more}`)
const listed = (words) => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`)
// A wide floor of a visitor would make very long sentences
const brief = (list) => (list.length > 9 ? `${list.slice(0, 8).join(', ')}, …` : list.join(', '))
const gridOf = (rows) => rows.map((row) => [...row])
const digitOf = (stone) => stone.charCodeAt(0) - 96
const piecesOf = (row, w) => range(0, row.length - w + 1).map((c) => row.slice(c, c + w))
// Every different row of the picture gets the next number, from 1 on
const numbersOf = (picture) => { const numbers = new Map(); for (const row of picture) if (!numbers.has(row)) numbers.set(row, numbers.size + 1); return numbers }
// Everything that both quicker ways draw: the numbers of the rows found, line by line, and the search in the columns
function drawing(floor, picture) {
  const h = picture.length, w = picture[0].length, high = floor.length, wide = Math.max(0, floor[0].length - w + 1)
  const numbers = numbersOf(picture), wanted = picture.map((row) => numbers.get(row)), found = floor.map((row) => piecesOf(row, w).map((x) => numbers.get(x) ?? 0))
  // The first `filled` lines, and `part` numbers of the next one
  const table = (filled, tone = {}, part = 0) => ({ rows: found.map((row, r) => (wide ? row.map((x, c) => (r < filled || (r === filled && c < part) ? x : '')) : [''])), top: range(0, Math.max(1, wide)).map(String), left: range(0, high).map(String), tone })
  const column = (c) => found.map((row) => row[c]), starts = (c) => range(0, high - h + 1).filter((r) => wanted.every((x, i) => found[r + i][c] === x))
  const seen = (r, c) => range(0, h).map((i) => [r + i, c])
  return { h, w, high, wide, numbers, wanted, found, table, column, starts, seen }
}
const begins = (rows) => (rows.length ? `The picture begins in ${rows.length > 1 ? 'rows' : 'row'} ${listed(rows.map(String))}.` : 'The picture is not there.')

export default {
  rank: 769,
  title: 'Find a small picture in a large one',
  known: ['two-dimensional pattern matching', 'rolling hash in two dimensions'],
  also: ['2D pattern matching', 'Rabin-Karp for a matrix', 'Baker-Bird algorithm', 'find a submatrix in a matrix'],
  level: 'hard',
  sections: ['matrices'],
  tags: ['rolling hash', 'string matching', 'matrix'],
  topics: ['hash-tables'],
  about: 'An old floor is laid with coloured stones. At how many places does it show the small picture from a pattern book?',

  task: [
    'An archaeologist cleans an old floor of coloured stones, laid in straight rows. She writes down a letter from a to i for the colour of each stone. In a pattern book of the same time she finds a small picture, drawn stone by stone as well.',
    'You get the rows of the `floor` and the rows of the `picture`. Return at how many places the floor shows the picture. Every stone has to have the right colour. Two places may overlap, but the picture may not be turned or mirrored.',
  ],
  call: {
    name: 'countPlaces',
    takes: {
      floor: { type: 'string[]', label: 'Rows of the floor', least: 1, upTo: 300, most: 5 },
      picture: { type: 'string[]', label: 'Rows of the picture', least: 1, upTo: 150, most: 4 },
    },
    gives: 'int',
    valid({ floor, picture }) {
      for (const [name, rows, most] of [['Rows of the floor', floor, 300], ['Rows of the picture', picture, 150]]) {
        if (rows.some((row) => !/^[a-i]+$/.test(row) || row.length > most)) return `${name}: 1 to ${most} letters from a to i in each row.`
        if (rows.some((row) => row.length !== rows[0].length)) return `${name}: all rows need the same length.`
      }
    },
  },
  examples: [
    { in: { floor: ['ababc', 'babaa', 'cbacb'], picture: ['ab', 'ba'] }, out: 3, why: 'The picture begins in row 0 at the columns 0 and 2, and in row 1 at column 1. The third place overlaps both others.' },
    { in: { floor: ['aaaa', 'aaaa'], picture: ['aa'] }, out: 6, why: 'In each of the two rows it begins at the columns 0, 1 and 2.' },
    { in: { floor: ['cab', 'cab'], picture: ['ab', 'ca'] }, out: 0, why: 'Both rows of the picture are there, “ab” in row 0 and “ca” in row 1. But they do not begin at the same column.' },
  ],
  limits: [
    { is: 'A floor of 1 to 300 rows with 1 to 300 stones each', so: 'That is up to 90,000 stones. Looking at each of them a few times is fine.', met: ({ floor }) => floor.length === 300 && floor[0].length === 300 },
    { is: 'A picture of 1 to 150 rows with 1 to 150 stones each', so: 'The largest one has room at 22,801 places. To compare all its stones at each of them takes 513 million looks.', met: ({ picture }) => picture.length === 150 && picture[0].length === 150 },
    { is: 'The picture can be larger than the floor', so: 'Then it has no place at all, and the answer is 0.', met: ({ floor, picture }) => picture.length > floor.length },
    { is: '9 colours', so: 'So each colour can be a digit from 1 to 9.', met: ({ floor }) => floor.some((row) => row.includes('i')) },
  ],
  hints: [
    'First think of a picture with only one row. Then it is a word that is searched in every row of the floor. What is missing for a second row?',
    'Give each row of the picture a number and note at each stone of the floor which of these rows begins there. What does the picture look like in these notes?',
    'Two pieces side by side have all stones in common except one at each end. How can you write a piece as one number, so that the next one follows from it in two small steps?',
  ],
  asks: {
    views: { floor: { type: 'grid', label: 'floor' }, picture: { type: 'grid', label: 'picture' } },
    *steps({ floor, picture }) {
      const block = (r, c) => [[r, c], [r, c + 1], [r + 1, c], [r + 1, c + 1]], draw = (say, tone = {}, low = {}) => ({ say, floor: { rows: gridOf(floor), top: range(0, 5).map(String), left: range(0, 3).map(String), tone }, picture: { rows: gridOf(picture), tone: low } })
      yield draw('The floor has 3 rows with 5 stones each, one letter for each colour. The picture has 2 rows with 2 stones.')
      yield draw('Here it is to be seen: all four stones have the right colour.', { good: block(0, 0) }, { good: block(0, 0) })
      yield draw('One column further they do not. Where the picture has an a, the floor has a b, and the other way round.', { bad: block(0, 1) }, { bad: block(0, 0) })
      yield draw('Two columns further it is there again.', { good: block(0, 2) }, { good: block(0, 0) })
      yield draw('And here too. This place has stones in common with the other two, and that is allowed.', { good: block(1, 1), pair: [[1, 0], [0, 0], [0, 1], [0, 2], [0, 3], [1, 3]] }, { good: block(0, 0) })
      yield draw('There are no more. Asked for is the number of places: 3.')
    },
  },
  hidden: [
    { name: 'One stone', in: { floor: ['a'], picture: ['a'] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'One stone of another colour', in: { floor: ['a'], picture: ['b'] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'As large as the floor', in: { floor: ['abc', 'def'], picture: ['abc', 'def'] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Higher than the floor', in: { floor: ['ab'], picture: ['ab', 'ab'] }, breaks: 'Code that reads below the last row of the floor. Here the picture has more rows than the floor, so it can be nowhere.' },
    { name: 'Wider than the floor', in: { floor: ['a', 'a'], picture: ['aa'] }, breaks: 'Code that reads past the right edge of the floor. Here the picture is wider than the floor, so it can be nowhere.' },
    { name: 'Two equal rows and another one', in: { floor: ['abab', 'abab', 'abba', 'baab'], picture: ['ab', 'ab', 'ba'] }, breaks: 'Code that adds up the colours and forgets their order.', catches: ['Finds the rows, but not at the same column', 'Leaves out the last row and the last column of places', 'Adds up the colours and forgets their order'] },
    { name: 'Only in the last corner', in: { floor: ['aaaa', 'aaaa', 'aaab'], picture: ['aa', 'ab'] }, breaks: 'Code that leaves out the last row and the last column of places.', catches: ['Finds the rows, but not at the same column', 'Leaves out the last row and the last column of places'] },
    { name: 'The right colours in the wrong order', in: { floor: ['abba', 'baab'], picture: ['ab', 'ab'] }, breaks: 'Code that finds the rows, but not at the same column.', catches: ['Finds the rows, but not at the same column', 'Adds up the colours and forgets their order'] },
    { name: 'One column of stones', in: { floor: ['a', 'b', 'a', 'b'], picture: ['a', 'b'] }, breaks: 'Code that leaves out the last row and the last column of places.', catches: ['Leaves out the last row and the last column of places'] },
    { name: 'All nine colours', in: { floor: ['abcdefghi', 'bcdefghia'], picture: ['ghi', 'hia'] }, breaks: 'Code that leaves out the last row and the last column of places.', catches: ['Leaves out the last row and the last column of places'] },
    { name: 'Two hits share a stone', in: { floor: ['aaaab'], picture: ['aa'] }, breaks: 'Code that goes on behind the picture after each hit.', catches: ['Goes on behind the picture after each hit'] },
    { name: 'Random, size 300', size: 300, make: 'random', breaks: 'Code that adds up the colours and forgets their order.', catches: ['Finds the rows, but not at the same column', 'Adds up the colours and forgets their order'] },
    { name: 'Hardest, size 300', size: 300, make: 'worst', breaks: 'Code that goes on behind the picture after each hit.', catches: ['Goes on behind the picture after each hit', 'Finds the rows, but not at the same column'], near: ['lay-it-everywhere: js'] },
  ],
  random(r, n) {
    const high = n ?? r.int(1, 4), wide = n ?? r.int(1, 5), letters = n ? r.pick(['ab', 'abc', 'abcdefghi']) : r.pick(['ab', 'ab', 'abc'])
    // A large floor repeats a small tile, with some wrong stones in it.
    const tile = range(0, r.int(1, 7)).map(() => ''), across = r.int(1, 7), rows = tile.map(() => r.word(across, letters))
    const floor = range(0, high).map((y) => (n ? rows[y % rows.length].repeat(Math.ceil(wide / across)).slice(0, wide) : r.word(wide, letters)))
    if (n) for (let i = 0; i < n / 6; i++) { const y = r.int(0, n - 1), x = r.int(0, n - 1); floor[y] = floor[y].slice(0, x) + r.pick([...letters]) + floor[y].slice(x + 1) }
    const h = r.int(1, n ? Math.ceil(n / 3) : Math.min(high, 3)), w = r.int(1, n ? Math.ceil(n / 3) : Math.min(wide, 3))
    const y = r.int(0, high - h), x = r.int(0, wide - w), own = !n && r.chance(0.2), size = r.int(1, 3)
    return { floor, picture: own ? range(0, r.int(1, 3)).map(() => r.word(size, letters)) : floor.slice(y, y + h).map((row) => row.slice(x, x + w)) }
  },
  worst(n) {
    const half = Math.max(1, Math.floor(n / 2)), row = 'a'.repeat(n)
    return { floor: range(0, n).map((y) => (y < n - 1 ? row : `${row.slice(1)}b`)), picture: Array(half).fill('a'.repeat(half)) }
  },

  approaches: [
    {
      id: 'lay-it-everywhere',
      name: 'Lay the picture at every place',
      time: 'O(R · C · h · w)', space: 'O(1)',
      cost: 'The floor has R rows and C columns, the picture h rows and w columns. At up to R · C places up to h · w stones are compared. If most of the floor has one colour, a wrong place is noticed late.',
      idea: 'Lay the picture on the floor, first in the upper left corner, then one column further each time, then one row lower. Compare stone by stone. As soon as one is wrong, go on to the next place. If all agree, count the place.',
      right: 'Every place where the picture has room is tried once, also those that overlap. And a place counts only if each stone was compared. So no place can be missing and none can be wrong.',
      use: 'For small pictures. It needs no preparation, and on a colourful floor nearly every wrong place shows within the first stones.',
      views: { floor: { type: 'grid', label: 'floor' }, picture: { type: 'grid', label: 'picture' } },
      *steps({ floor, picture }) {
        const h = picture.length, w = picture[0].length, high = floor.length, wide = floor[0].length
        let places = 0
        const draw = (tone = {}, low = {}) => ({ vars: { places }, floor: { rows: gridOf(floor), top: range(0, wide).map(String), left: range(0, high).map(String), tone }, picture: { rows: gridOf(picture), tone: low } })
        yield { at: 'begin', say: `Wanted is at how many places the floor shows the picture. ${h > high || w > wide ? 'But the picture is larger than the floor.' : 'Lay it at every place where it has room, and compare.'}`, ...draw() }
        for (let r = 0; r + h <= high; r++) for (let c = 0; c + w <= wide; c++) {
          const cells = range(0, h * w).map((k) => [Math.floor(k / w), k % w]), wrong = cells.findIndex(([i, j]) => floor[r + i][c + j] !== picture[i][j]), agree = wrong < 0 ? cells : cells.slice(0, wrong)
          const on = ([i, j]) => [r + i, c + j]
          if (wrong < 0) places++
          const x = cells[wrong], say = wrong < 0 ? `${h * w === 1 ? 'the stone agrees' : `all ${h * w} stones agree`}. That is place number ${places}.`
            : `${wrong ? `${some(wrong, 'stone agrees', 'stones agree')}, then` : 'right at the beginning'} there is ${floor[r + x[0]][c + x[1]]} and not ${picture[x[0]][x[1]]}. Go on at once.`
          yield { at: wrong < 0 ? ['compare', 'count'] : 'compare', say: `Row ${r}, column ${c}: ${say}`, ...draw({ good: agree.map(on), bad: x ? [on(x)] : [] }, { good: agree, bad: x ? [x] : [] }) }
        }
        yield { at: 'end', say: `${h > high || w > wide ? 'There is no place where it has room' : 'Every place was tried'}. The answer is ${places}.`, ...draw() }
        return places
      },
      code: {
        python: `
def count_places(floor, picture):
    h, w = len(picture), len(picture[0])
    places = 0                                             #@ begin
    for r in range(len(floor) - h + 1):
        for c in range(len(floor[0]) - w + 1):
            if all(floor[r + i][c:c + w] == picture[i] for i in range(h)):   #@ compare
                places += 1                                #@ count
    return places                                          #@ end
`,
        js: `
function countPlaces(floor, picture) {
  const h = picture.length, w = picture[0].length;
  let places = 0;                                          //@ begin
  for (let r = 0; r + h <= floor.length; r++) {
    for (let c = 0; c + w <= floor[0].length; c++) {
      let same = true;
      for (let i = 0; i < h && same; i++) {
        for (let j = 0; j < w && same; j++) {
          same = floor[r + i][c + j] === picture[i][j];    //@ compare
        }
      }
      if (same) places++;                                  //@ count
    }
  }
  return places;                                           //@ end
}
`,
        java: `
class Solution {
  static int countPlaces(String[] floor, String[] picture) {
    int h = picture.length, w = picture[0].length();
    int places = 0;                                        //@ begin
    for (int r = 0; r + h <= floor.length; r++) {
      for (int c = 0; c + w <= floor[0].length(); c++) {
        boolean same = true;
        for (int i = 0; i < h && same; i++) {
          same = floor[r + i].startsWith(picture[i], c);   //@ compare
        }
        if (same) places++;                                //@ count
      }
    }
    return places;                                         //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int countPlaces(const vector<string>& floor, const vector<string>& picture) {
  int h = picture.size(), w = picture[0].size();
  int places = 0;                                          //@ begin
  for (int r = 0; r + h <= (int)floor.size(); r++) {
    for (int c = 0; c + w <= (int)floor[0].size(); c++) {
      bool same = true;
      for (int i = 0; i < h && same; i++) {
        same = floor[r + i].compare(c, w, picture[i]) == 0;   //@ compare
      }
      if (same) places++;                                  //@ count
    }
  }
  return places;                                           //@ end
}
`,
      },
    },
    {
      id: 'number-the-rows',
      name: 'Give each row of the picture a number',
      time: 'O(R · C · (h + w))', space: 'O(R · C)',
      cost: 'For each stone of the floor a piece of w stones is cut out and looked up, and later up to h numbers are compared downwards. For a picture of 150 by 150 that is 300 steps for each place and not 22,500.',
      idea: [
        'Number the rows of the picture. Equal rows get the same number, for they cannot be told apart on the floor either.',
        'Then look at the floor row by row. At each stone cut out a piece as wide as the picture. If it is a row of the picture, write down its number, otherwise 0.',
        'In these notes every row of the picture is a single number. The picture has become a column: with the rows “ab” and “ba” it is 1 and below it 2. So go down each column and look for this short list.',
      ],
      right: 'The number at a place says exactly which row of the picture begins there. If the right numbers stand below each other, all rows of the picture begin at the same column, in rows that follow each other. That is what a place of the picture is, and every such place gives these numbers.',
      use: 'For most real sizes. It is short, uses only a table, and it is certain.',
      views: { floor: { type: 'grid', label: 'floor' }, numbers: { type: 'map', label: 'number of each row of the picture' }, found: { type: 'grid', label: 'which of these rows begins here' } },
      *steps({ floor, picture }) {
        const d = drawing(floor, picture), pairs = [...d.numbers]
        let places = 0
        const draw = (filled, tone, low, rows) => ({ vars: { places }, floor: { rows: gridOf(floor), left: range(0, d.high).map(String), tone: tone ?? {} }, numbers: { pairs, tone: rows ?? {} }, found: d.table(filled, low) })
        yield { at: 'number', say: `Number the rows of the picture: ${pairs.map(([row, k]) => `“${row}” is ${k}`).join(', ')}. ${pairs.length < d.h ? 'Equal rows have the same number. ' : ''}So the picture is ${d.wanted.join(', ')} from top to bottom.`, ...draw(0, {}, {}, { good: pairs.map(([row]) => row) }) }
        for (let r = 0; r < d.high; r++) {
          const pieces = piecesOf(floor[r], d.w), hits = d.found[r].flatMap((x, c) => (x ? [[r, c]] : []))
          yield { at: d.wide ? 'look' : [], say: d.wide ? `Row ${r}: ${pieces.length > 1 ? `the pieces are ${brief(pieces)}. They get` : `the only piece is ${pieces[0]}. It gets`} ${brief(d.found[r])}.${d.found[r].includes(0) ? ' A 0 means: no row of the picture.' : ''}` : `Row ${r} is too short for a piece of ${d.w} stones.`, ...draw(r + 1, { now: range(0, floor[r].length).map((c) => [r, c]) }, { good: hits, gone: d.found[r].flatMap((x, c) => (x ? [] : [[r, c]])) }) }
        }
        for (let c = 0; c < d.wide; c++) {
          const rows = d.starts(c), room = d.h <= d.high, on = rows.flatMap((r) => d.seen(r, c))
          places += rows.length
          yield { at: room ? (rows.length ? ['compare', 'count'] : 'compare') : [], say: `Column ${c}, from top to bottom: ${d.column(c).join(', ')}. Wanted is ${d.wanted.join(', ')}. ${room ? begins(rows) : 'The column is too short for it.'}`, ...draw(d.high, { good: rows.flatMap((r) => range(0, d.h * d.w).map((k) => [r + Math.floor(k / d.w), c + (k % d.w)])) }, { [rows.length ? 'good' : 'now']: rows.length ? on : range(0, d.high).map((r) => [r, c]) }) }
        }
        yield { at: 'end', say: `${d.wide ? 'All columns are done' : 'There is no column to look at'}. The floor shows the picture at ${some(places, 'place', 'places')}.`, ...draw(d.high) }
        return places
      },
      code: {
        python: `
def count_places(floor, picture):
    h, w = len(picture), len(picture[0])
    numbers = {}
    for row in picture:
        numbers.setdefault(row, len(numbers) + 1)          #@ number
    wanted = [numbers[row] for row in picture]

    found = []
    for row in floor:
        pieces = [row[c:c + w] for c in range(len(row) - w + 1)]
        found.append([numbers.get(piece, 0) for piece in pieces])   #@ look

    places = 0
    for c in range(len(floor[0]) - w + 1):
        column = [row[c] for row in found]
        for r in range(len(floor) - h + 1):
            if column[r:r + h] == wanted:                  #@ compare
                places += 1                                #@ count
    return places                                          #@ end
`,
        js: `
function countPlaces(floor, picture) {
  const h = picture.length, w = picture[0].length;
  const numbers = new Map();
  for (const row of picture) {
    if (!numbers.has(row)) numbers.set(row, numbers.size + 1);   //@ number
  }
  const wanted = picture.map((row) => numbers.get(row));

  const found = [];
  for (const row of floor) {
    const line = [];
    for (let c = 0; c + w <= row.length; c++) {
      line.push(numbers.get(row.slice(c, c + w)) ?? 0);    //@ look
    }
    found.push(line);
  }

  let places = 0;
  for (let c = 0; c + w <= floor[0].length; c++) {
    for (let r = 0; r + h <= floor.length; r++) {
      let k = 0;
      while (k < h && found[r + k][c] === wanted[k]) k++;  //@ compare
      if (k === h) places++;                               //@ count
    }
  }
  return places;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int countPlaces(String[] floor, String[] picture) {
    int h = picture.length, w = picture[0].length();
    int high = floor.length, wide = floor[0].length();
    Map<String, Integer> numbers = new HashMap<>();
    int[] wanted = new int[h];
    for (int i = 0; i < h; i++) {
      numbers.putIfAbsent(picture[i], numbers.size() + 1);   //@ number
      wanted[i] = numbers.get(picture[i]);
    }

    int[][] found = new int[high][wide];
    for (int r = 0; r < high; r++) {
      for (int c = 0; c + w <= wide; c++) {
        found[r][c] = numbers.getOrDefault(floor[r].substring(c, c + w), 0);   //@ look
      }
    }

    int places = 0;
    for (int c = 0; c + w <= wide; c++) {
      for (int r = 0; r + h <= high; r++) {
        int k = 0;
        while (k < h && found[r + k][c] == wanted[k]) k++;   //@ compare
        if (k == h) places++;                              //@ count
      }
    }
    return places;                                         //@ end
  }
}
`,
        cpp: `
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

int countPlaces(const vector<string>& floor, const vector<string>& picture) {
  int h = picture.size(), w = picture[0].size();
  int high = floor.size(), wide = floor[0].size();
  unordered_map<string, int> numbers;
  vector<int> wanted;
  for (const string& row : picture) {
    numbers.insert({row, (int)numbers.size() + 1});        //@ number
    wanted.push_back(numbers[row]);
  }

  vector<vector<int>> found(high, vector<int>(wide, 0));
  for (int r = 0; r < high; r++) {
    for (int c = 0; c + w <= wide; c++) {
      auto it = numbers.find(floor[r].substr(c, w));
      if (it != numbers.end()) found[r][c] = it->second;   //@ look
    }
  }

  int places = 0;
  for (int c = 0; c + w <= wide; c++) {
    for (int r = 0; r + h <= high; r++) {
      int k = 0;
      while (k < h && found[r + k][c] == wanted[k]) k++;   //@ compare
      if (k == h) places++;                                //@ count
    }
  }
  return places;                                           //@ end
}
`,
      },
    },
    {
      id: 'one-in-one-out',
      name: 'One stone comes in, one goes out',
      time: 'O(R · C)', space: 'O(R · C)',
      cost: 'Each stone comes into a number once and goes out of it once, first along its row and then down its column. The size of the picture plays no part: 300 by 300 stones need a few hundred thousand small steps. The picture itself is read once as well.',
      idea: [
        'Make a digit of each colour: a is 1, b is 2. Then a whole row of the picture is one number, and “ab” becomes 12. A piece of the floor has the same number only if it has the same stones in the same order.',
        'The next piece to the right needs no new reading. After 1, 2 comes a 1: put it behind, that gives 121. Take the first digit away, that leaves 21. **Two small steps, however wide the picture is.**',
        'A table turns these numbers into the numbers of the rows, as before. What is left are columns of small numbers, and the picture is a column as well: 1, 2. So use the same trick once more, from top to bottom.',
        'In a wide picture such a number would have hundreds of digits. So the code keeps only the remainder by a large prime. In 121 a place further left is worth 10 times as much. The code takes 1,009 times instead, the **base**, because there can be up to 150 row numbers, too many for one digit.',
      ],
      right: [
        'To put a digit behind multiplies all others by the base. When the first digit leaves, w digits have been put behind it. So it was multiplied by the base w times, and just that much (`worth`) is subtracted. So the number always belongs to the w stones in the window, and the same holds for the h numbers in a column.',
        'Equal pieces always have equal remainders, so no place is missed. Two different pieces could have the same one by chance. With a prime of more than a trillion this is so rare that it is accepted here.',
      ],
      use: 'For large pictures, or if many places have to be checked quickly. If chance is not allowed at all, compare the stones once more at each hit.',
      views: { floor: { type: 'grid', label: 'floor, each colour as a digit' }, numbers: { type: 'map', label: 'number of each row of the picture' }, found: { type: 'grid', label: 'which of these rows begins here' } },
      *steps({ floor, picture }) {
        const d = drawing(floor, picture), code = (row) => [...row].map(digitOf).join(''), pairs = [...d.numbers].map(([row, k]) => [code(row), k]), goal = d.wanted.join('')
        const cells = floor.map((row) => [...row].map(digitOf)), colours = [...new Set([...floor, ...picture].join(''))].sort()
        let places = 0
        const draw = (filled, tone, low, rows, part) => ({ vars: { places }, floor: { rows: cells, left: range(0, d.high).map(String), tone: tone ?? {} }, numbers: { pairs, tone: rows ?? {} }, found: d.table(filled, low, part) })
        const means = (x) => (x ? `The table says ${x}.` : 'It is not in the table, so note 0.')
        yield { at: 'number', say: `Make a digit of each colour: ${colours.slice(0, 4).map((x) => `${x} = ${digitOf(x)}`).join(', ')}${colours.length > 4 ? ' and so on' : ''}. Then each row of the picture is one number: ${picture.map(code).join(', ')}. The table gives them short numbers.`, ...draw(0, {}, {}, { good: pairs.map(([x]) => x) }) }
        yield { at: 'goal', say: `Downwards the picture is ${d.wanted.join(', ')} in short numbers. As one number: ${goal}. Each digit is a whole row now, not a colour. Search for it in the columns.`, ...draw(0) }
        for (let r = 0; r < d.high; r++) {
          const pieces = piecesOf(floor[r], d.w).map(code), row = d.found[r]
          if (!d.wide) { yield { at: 'in', say: `Row ${r} is over before ${d.w} digits are together. The picture is too wide.`, ...draw(0, { now: range(0, floor[r].length).map((c) => [r, c]) }) }; continue }
          if (r) { yield { at: d.wide > 1 ? ['in', 'out', 'look'] : ['in', 'look'], say: `Row ${r} in the same way: ${brief(pieces)}. The table makes ${brief(row)} of ${pieces.length > 1 ? 'them' : 'it'}.`, ...draw(r + 1, { now: range(0, floor[r].length).map((c) => [r, c]) }, { good: row.flatMap((x, c) => (x ? [[r, c]] : [])), gone: row.flatMap((x, c) => (x ? [] : [[r, c]])) }) }; continue }
          for (const [c, piece] of pieces.entries()) {
            const window = range(c, c + d.w).map((x) => [0, x]), low = { [row[c] ? 'good' : 'gone']: [[0, c]] }
            if (!c) yield { at: ['in', 'look'], say: `Row 0. Put its first ${d.w > 1 ? `${d.w} digits` : 'digit'} together: ${piece}. ${means(row[c])}`, ...draw(0, { pair: window }, low, row[c] ? { good: [piece] } : {}, 1) }
            else yield { at: ['in', 'out', 'look'], say: `One column on. Put ${piece.at(-1)} behind: ${pieces[c - 1]}${piece.at(-1)}. The ${pieces[c - 1][0]} at the front is worth ${pieces[c - 1][0]}${'0'.repeat(d.w)} there: ${pieces[c - 1]}${piece.at(-1)} - ${pieces[c - 1][0]}${'0'.repeat(d.w)} = ${piece}. ${means(row[c])}`, ...draw(0, { pair: window.slice(0, -1), good: [window.at(-1)], bad: [[0, c - 1]] }, low, row[c] ? { good: [piece] } : {}, c + 1) }
          }
        }
        for (let c = 0; c < d.wide; c++) {
          const rows = d.starts(c), room = d.h <= d.high, on = rows.flatMap((r) => d.seen(r, c)), column = d.column(c), codes = range(0, d.high - d.h + 1).map((r) => column.slice(r, r + d.h).join(''))
          places += rows.length
          yield { at: ['in', ...(d.h < d.high ? ['out'] : []), ...(rows.length ? ['count'] : [])], say: room ? `Column ${c} downwards${c ? '' : ', with the short numbers of the rows'}: ${codes.join(', ')}. Wanted is ${goal}. ${begins(rows)}` : `Column ${c} is over before ${d.h} numbers are together. The picture is too high.`, ...draw(d.high, { good: rows.flatMap((r) => range(0, d.h * d.w).map((k) => [r + Math.floor(k / d.w), c + (k % d.w)])) }, { [rows.length ? 'good' : 'now']: rows.length ? on : range(0, d.high).map((r) => [r, c]) }) }
        }
        yield { at: 'end', say: `${d.wide ? 'All columns are done' : 'There is no column to look at'}. The floor shows the picture at ${some(places, 'place', 'places')}.`, ...draw(d.wide ? d.high : 0) }
        return places
      },
      code: {
        python: `
PRIME, BASE = 1099511627689, 1009


def roll(digits, size):
    worth = pow(BASE, size, PRIME)
    value, values = 0, []
    for i, digit in enumerate(digits):
        value = (value * BASE + digit) % PRIME             #@ in
        if i >= size:
            value = (value - digits[i - size] * worth) % PRIME   #@ out
        if i >= size - 1:
            values.append(value)
    return values


def count_places(floor, picture):
    h, w = len(picture), len(picture[0])
    numbers, wanted = {}, []
    for row in picture:
        value = roll([ord(stone) - 96 for stone in row], w)[0]
        wanted.append(numbers.setdefault(value, len(numbers) + 1))   #@ number
    goal = roll(wanted, h)[0]                              #@ goal

    found = []
    for row in floor:
        values = roll([ord(stone) - 96 for stone in row], w)
        found.append([numbers.get(value, 0) for value in values])   #@ look

    places = 0
    for column in zip(*found):
        places += roll(column, h).count(goal)              #@ count
    return places                                          #@ end
`,
        js: `
const PRIME = 1099511627689, BASE = 1009;

function roll(digits, size) {
  let worth = 1, value = 0;
  for (let i = 0; i < size; i++) worth = (worth * BASE) % PRIME;
  const values = [];
  for (let i = 0; i < digits.length; i++) {
    value = (value * BASE + digits[i]) % PRIME;            //@ in
    if (i >= size) {
      value = (value - digits[i - size] * worth) % PRIME;  //@ out
      if (value < 0) value += PRIME;
    }
    if (i >= size - 1) values.push(value);
  }
  return values;
}

function countPlaces(floor, picture) {
  const h = picture.length, w = picture[0].length;
  const digitsOf = (row) => [...row].map((stone) => stone.charCodeAt(0) - 96);
  const numbers = new Map();
  const wanted = picture.map((row) => {
    const [value] = roll(digitsOf(row), w);
    if (!numbers.has(value)) numbers.set(value, numbers.size + 1);   //@ number
    return numbers.get(value);
  });
  const [goal] = roll(wanted, h);                          //@ goal

  const found = floor.map((row) => {
    return roll(digitsOf(row), w).map((value) => numbers.get(value) ?? 0);   //@ look
  });

  let places = 0;
  for (let c = 0; c < found[0].length; c++) {
    for (const value of roll(found.map((row) => row[c]), h)) {
      if (value === goal) places++;                        //@ count
    }
  }
  return places;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final long PRIME = 1099511627689L, BASE = 1009;

  static long[] roll(int[] digits, int size) {
    long worth = 1, value = 0;
    for (int i = 0; i < size; i++) worth = worth * BASE % PRIME;
    long[] values = new long[Math.max(0, digits.length - size + 1)];
    for (int i = 0; i < digits.length; i++) {
      value = (value * BASE + digits[i]) % PRIME;          //@ in
      if (i >= size) {
        value = (value - digits[i - size] * worth) % PRIME;   //@ out
        if (value < 0) value += PRIME;
      }
      if (i >= size - 1) values[i - size + 1] = value;
    }
    return values;
  }

  static int[] digitsOf(String row) {
    return row.chars().map(stone -> stone - 96).toArray();
  }

  static int countPlaces(String[] floor, String[] picture) {
    int h = picture.length, w = picture[0].length(), high = floor.length;
    Map<Long, Integer> numbers = new HashMap<>();
    int[] wanted = new int[h];
    for (int i = 0; i < h; i++) {
      long value = roll(digitsOf(picture[i]), w)[0];
      numbers.putIfAbsent(value, numbers.size() + 1);      //@ number
      wanted[i] = numbers.get(value);
    }
    long goal = roll(wanted, h)[0];                        //@ goal

    int wide = Math.max(0, floor[0].length() - w + 1);
    int[][] columns = new int[wide][high];
    for (int r = 0; r < high; r++) {
      long[] values = roll(digitsOf(floor[r]), w);
      for (int c = 0; c < wide; c++) {
        columns[c][r] = numbers.getOrDefault(values[c], 0);   //@ look
      }
    }

    int places = 0;
    for (int[] column : columns) {
      for (long value : roll(column, h)) {
        if (value == goal) places++;                       //@ count
      }
    }
    return places;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

const long long PRIME = 1099511627689LL, BASE = 1009;

vector<long long> roll(const vector<int>& digits, int size) {
  long long worth = 1, value = 0;
  for (int i = 0; i < size; i++) worth = worth * BASE % PRIME;
  vector<long long> values;
  for (int i = 0; i < (int)digits.size(); i++) {
    value = (value * BASE + digits[i]) % PRIME;            //@ in
    if (i >= size) {
      value = (value - digits[i - size] * worth) % PRIME;  //@ out
      if (value < 0) value += PRIME;
    }
    if (i >= size - 1) values.push_back(value);
  }
  return values;
}

vector<int> digitsOf(const string& row) {
  vector<int> digits;
  for (char stone : row) digits.push_back(stone - 96);
  return digits;
}

int countPlaces(const vector<string>& floor, const vector<string>& picture) {
  int h = picture.size(), w = picture[0].size(), high = floor.size();
  unordered_map<long long, int> numbers;
  vector<int> wanted;
  for (const string& row : picture) {
    long long value = roll(digitsOf(row), w)[0];
    numbers.insert({value, (int)numbers.size() + 1});      //@ number
    wanted.push_back(numbers[value]);
  }
  long long goal = roll(wanted, h)[0];                     //@ goal

  int wide = max(0, (int)floor[0].size() - w + 1);
  vector<vector<int>> columns(wide, vector<int>(high, 0));
  for (int r = 0; r < high; r++) {
    vector<long long> values = roll(digitsOf(floor[r]), w);
    for (int c = 0; c < wide; c++) {
      auto it = numbers.find(values[c]);
      if (it != numbers.end()) columns[c][r] = it->second;   //@ look
    }
  }

  int places = 0;
  for (const vector<int>& column : columns) {
    for (long long value : roll(column, h)) {
      if (value == goal) places++;                         //@ count
    }
  }
  return places;                                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Goes on behind the picture after each hit',
      js: `
function countPlaces(floor, picture) {
  const h = picture.length, w = picture[0].length;
  let places = 0;
  for (let r = 0; r + h <= floor.length; r++) {
    for (let c = 0; c + w <= floor[0].length; c++) {
      if (picture.every((row, i) => floor[r + i].startsWith(row, c))) { places++; c += w - 1; }
    }
  }
  return places;
}
`,
    },
    {
      name: 'Finds the rows, but not at the same column',
      js: `
function countPlaces(floor, picture) {
  const h = picture.length, w = picture[0].length;
  let places = 0;
  for (let r = 0; r + h <= floor.length; r++) {
    for (let c = 0; c + w <= floor[0].length; c++) {
      if (picture.every((row, i) => (i ? floor[r + i].includes(row) : floor[r].startsWith(row, c)))) places++;
    }
  }
  return places;
}
`,
    },
    {
      name: 'Leaves out the last row and the last column of places',
      js: `
function countPlaces(floor, picture) {
  const h = picture.length, w = picture[0].length;
  let places = 0;
  for (let r = 0; r < Math.max(1, floor.length - h); r++) {
    for (let c = 0; c < Math.max(1, floor[0].length - w); c++) {
      if (picture.every((row, i) => floor[r + i]?.startsWith(row, c))) places++;
    }
  }
  return places;
}
`,
    },
    {
      name: 'Adds up the colours and forgets their order',
      js: `
function countPlaces(floor, picture) {
  const h = picture.length, w = picture[0].length;
  const sum = (row) => [...row].reduce((s, stone) => s + stone.charCodeAt(0) - 96, 0);
  const wanted = picture.map(sum);
  let places = 0;
  for (let r = 0; r + h <= floor.length; r++) {
    for (let c = 0; c + w <= floor[0].length; c++) {
      if (wanted.every((s, i) => sum(floor[r + i].slice(c, c + w)) === s)) places++;
    }
  }
  return places;
}
`,
    },
  ],
  mistakes: [
    { title: 'Jumping over places that overlap', text: 'After a hit it is tempting to go on behind the picture. But the next place can begin inside it. In a row of four equal stones a picture of two has three places, not two.', wrong: 'Goes on behind the picture after each hit', shows: { floor: ['aaaa'], picture: ['aa'] } },
    { title: 'Finding the rows only one by one', text: 'It is not enough that the next row of the floor contains the next row of the picture somewhere. It has to begin at the same column. That is why the numbers are read down one column.', wrong: 'Finds the rows, but not at the same column', shows: { floor: ['cab', 'cab'], picture: ['ab', 'ca'] } },
    { title: 'Stopping one place too early', text: 'With 5 columns and a picture of 2 there are 5 − 2 + 1 = 4 places, not 3. The picture may touch the right and the lower edge.', wrong: 'Leaves out the last row and the last column of places', shows: { floor: ['aab'], picture: ['ab'] } },
    { title: 'A number that does not know the order', text: 'If the digits are only added up, “ab” and “ba” both give 3. Only because each digit has its own worth, as in 12 and 21, the number tells the order of the stones too.', wrong: 'Adds up the colours and forgets their order', shows: { floor: ['ba'], picture: ['ab'] } },
    { title: 'A remainder below 0', text: 'When the first digit is taken away, the difference can be negative. In JavaScript, Java and C++ the remainder is negative then too and does not agree with the number of an equal piece. Add the prime once. In Python this does not happen.' },
  ],
  questions: [
    { q: 'How likely is it that chance spoils the answer?', a: 'If the remainders are spread evenly, two different pieces agree once in a trillion comparisons. Somebody who knows prime and base could look for such pieces on purpose, though. Against that the base is chosen at random when the program starts.' },
    { q: 'Is it possible in the same time without chance?', a: 'Yes. Put the rows of the picture into a tree of letters and walk along every row of the floor once, so you know which row ends where. Then search the columns with a table that never looks back. This is the algorithm of Baker and Bird. It takes more code.' },
    { q: 'What if the picture may be turned?', a: 'Turn the picture itself by a quarter, a half and three quarters and search each form. A picture that looks the same after a turn must be searched only once, otherwise its places count several times. With mirror images there are up to eight forms.' },
    { q: 'Does it work for photos?', a: 'Only for exact copies, for example a symbol in a screenshot. In photos the same thing has slightly different colours each time. There one calculates for every place how much it looks like the picture and takes the best ones.' },
    { q: 'What if a hundred pictures of the same size are searched?', a: 'Calculate for every place one number for the whole window, along the rows and then, with another base, down the columns. With the same base “ab” over “cd” and “ac” over “bd” would get the same number. Put the numbers of the hundred pictures into a set. Then one look for each place is enough.' },
  ],
  related: ['fingerprint-of-a-text', 'find-a-word-in-a-text', 'find-many-words-in-one-walk', 'sums-of-rectangles-in-a-grid'],
}
