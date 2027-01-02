const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
// The cells of the places a to b - 1 on the uncut film
const cells = (cols, a, b) => range(a, b).map((i) => [Math.floor(i / cols), i % cols])
const row = (r, a, b) => range(a, b).map((c) => [r, c])
const places = (n) => (n === 1 ? '1 place is' : `${n} places are`)

export default {
  rank: 717,
  title: 'Number in a grid sorted row after row',
  known: ['row-major order'],
  also: ['search a 2d matrix', 'search in a row-wise sorted matrix', 'binary search on a flattened grid'],
  level: 'medium',
  sections: ['matrices'],
  tags: ['binary search', 'matrix'],
  topics: ['searching'],
  about: 'Each row of a grid rises and begins above the end of the row before. In which row and column does a number stand?',

  task: [
    'A roll of film from a long journey was cut into strips of equal length, and the strips were glued below each other on a sheet. Under every photo stands the minute of the journey at which it was taken. So the minutes in `sheet` rise from left to right, and each row begins later than the row above it ends.',
    'Return the row and the column of the photo taken at `minute`, both counted from 0. If no photo was taken then, return `[-1, -1]`.',
  ],
  call: {
    name: 'placeOnSheet',
    takes: {
      sheet: { type: 'int[][]', label: 'Minutes on the sheet', min: 0, max: 1000000, least: 1, upTo: 300, most: 4 },
      minute: { type: 'int', label: 'Minute', min: 0, max: 1000000 },
    },
    gives: 'int[]',
    valid({ sheet }) {
      const cols = sheet[0].length, film = sheet.flat()
      if (!cols || sheet.some((r) => r.length !== cols)) return 'Minutes on the sheet: all rows need the same number of photos, at least one.'
      if (cols > 300) return 'Minutes on the sheet: at most 300 photos in a row.'
      if (film.some((x, i) => i && film[i - 1] >= x)) return 'Minutes on the sheet: read row after row, each minute has to be higher than the one before.'
    },
  },
  examples: [
    { in: { sheet: [[4, 9, 12, 17, 23], [26, 31, 38, 40, 45], [52, 58, 63, 71, 76]], minute: 52 }, out: [2, 0], why: 'The photo of minute 52 is the first one in the third row. Rows and columns are counted from 0.' },
    { in: { sheet: [[3, 8], [11, 15], [20, 24], [30, 33]], minute: 17 }, out: [-1, -1], why: 'One photo was taken at minute 15 and the next one at 20. There is none for 17.' },
    { in: { sheet: [[6, 10, 19]], minute: 19 }, out: [0, 2], why: 'A single row is fine too. The last photo is the right one.' },
  ],
  limits: [
    { is: '1 to 300 rows and 1 to 300 columns', so: 'That makes up to 90,000 photos. If each look rules out half of them, 17 looks are enough.' },
    { is: 'Each row begins with a higher number than the row above ends with', so: 'So one photo says something about all others: what comes before it on the film is earlier, what follows is later.', met: ({ sheet }) => sheet.length > 1 },
    { is: 'Minutes from 0 to 1,000,000, none of them twice', so: 'So there is at most one right photo, and the answer is clear.' },
  ],
  hints: [
    'Imagine the strips glued together again, the end of each row to the beginning of the next. What do you get?',
    'You know how to find a number in one long sorted list. The only thing missing is where the photo with number 7 of the film lies on the sheet.',
    'Every full row takes up as many photos as there are columns. So how many full rows fit in front of photo 7, and how many photos are left over?',
  ],
  asks: {
    views: { sheet: { type: 'grid', label: 'the sheet: the minute of each photo' } },
    *steps({ sheet }) {
      const draw = (say, tone = {}, vars = {}) => ({ say, vars: { minute: 52, ...vars }, sheet: { rows: sheet, tone } })
      yield draw('A film with 15 photos was cut into 3 strips of 5. Each number is the minute at which a photo was taken.')
      yield draw('In every strip the minutes rise from left to right.', { pair: row(1, 0, 5) })
      yield draw('Each strip begins where the one above was cut off: after 23 comes 26, after 45 comes 52.', { pair: [[0, 4], [1, 0]], now: [[1, 4], [2, 0]] })
      yield draw('We look for minute 52. The photos of 45 and 58 are close to it, but that does not count.', { bad: [[1, 4], [2, 1]] })
      yield draw('Minute 52 stands in row 2, column 0, counted from 0. Return [2, 0].', { good: [[2, 0]] }, { answer: '[2, 0]' })
    },
  },
  hidden: [
    { name: 'One photo, the right one', in: { sheet: [[7]], minute: 7 }, breaks: 'Code that stops when a single place is left, without looking at it.', catches: ['Stops when a single place is left, without looking at it'] },
    { name: 'One photo, another minute', in: { sheet: [[7]], minute: 8 }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'A single column', in: { sheet: [[2], [5], [9], [14], [20]], minute: 14 }, breaks: 'Code that skips the row that begins with exactly this number.', catches: ['Divides by the number of rows instead of the columns', 'Skips the row that begins with exactly this number'] },
    { name: 'The very first photo', in: { sheet: [[1, 4, 6, 9], [12, 13, 18, 21]], minute: 1 }, breaks: 'Code that stops when a single place is left, without looking at it.', catches: ['Stops when a single place is left, without looking at it'] },
    { name: 'The very last photo', in: { sheet: [[1, 4, 6, 9], [12, 13, 18, 21]], minute: 21 }, breaks: 'Code that divides by the number of rows instead of the columns.', catches: ['Divides by the number of rows instead of the columns', 'Stops when a single place is left, without looking at it'] },
    { name: 'At the end of a row', in: { sheet: [[1, 4, 6], [8, 13, 18], [22, 25, 29], [31, 36, 40]], minute: 18 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Between the end of a row and the next', in: { sheet: [[5, 6, 7, 8, 9], [15, 16, 17, 18, 19]], minute: 12 }, breaks: 'Code that divides by the number of rows instead of the columns.', catches: ['Divides by the number of rows instead of the columns'] },
    { name: 'Before the first photo', in: { sheet: [[10, 20], [30, 40], [50, 60]], minute: 3 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'After the last photo', in: { sheet: [[10, 20], [30, 40], [50, 60]], minute: 61 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Smallest and largest number', in: { sheet: [[0], [1000000]], minute: 1000000 }, breaks: 'Code that skips the row that begins with exactly this number, or that divides by the number of rows instead of the columns.', catches: ['Divides by the number of rows instead of the columns', 'Skips the row that begins with exactly this number', 'Stops when a single place is left, without looking at it'] },
    { name: 'Minute 0 is on the sheet', in: { sheet: [[0, 4], [7, 9]], minute: 0 }, breaks: 'Code that takes the 0 it has found for “nothing found”.', catches: ['Stops when a single place is left, without looking at it'] },
    { name: 'Random, size 300', size: 300, make: 'random', breaks: 'Code that does much more than it has to. This is the largest size there is.' },
    { name: 'Hardest, size 300', size: 300, make: 'worst', breaks: 'Work that grows faster than it has to, on the input that makes the most of it.' },
  ],
  random(r, n) {
    const rows = n ?? r.int(1, 4), cols = n ?? r.int(1, 5), sheet = []
    let x = r.int(0, 4)
    for (let y = 0; y < rows; y++) sheet.push(range(0, cols).map(() => { const now = x; x += r.int(1, n ? 11 : 4); return now }))
    return { sheet, minute: r.chance(0.7) ? r.pick(r.pick(sheet)) : r.int(0, x) }
  },
  worst: (n) => ({ sheet: range(0, n).map((r) => range(0, n).map((c) => 2 * (r * n + c))), minute: 2 * n * n - 1 }),

  approaches: [
    {
      id: 'every-photo',
      name: 'Look at every photo',
      time: 'O(r · c)', space: 'O(1)',
      cost: 'r is the number of rows, c the number of columns. If the photo is the last one or is missing, all r · c numbers are read.',
      idea: ['Go through the sheet row by row, from left to right, and compare each minute with the one you want. The place where they are equal is the answer. If you come to the end, there is no such photo.'],
      right: 'The walk passes every photo exactly once. If the minute is on the sheet, the walk comes to it and knows at that moment in which row and column it stands.',
      use: 'For a sheet with a few dozen photos, or when nobody can promise that the minutes rise from row to row.',
      views: { sheet: { type: 'grid', label: 'the sheet' } },
      *steps({ sheet, minute }) {
        const rows = sheet.length, cols = sheet[0].length
        const draw = (at, say, vars, tone) => ({ at, say, vars: { minute, ...vars }, sheet: { rows: sheet, tone } })
        yield draw('rows', `Look for minute ${minute}. Begin with row 0 and compare photo by photo.`, {}, {})
        for (let r = 0; r < rows; r++) {
          const c = sheet[r].indexOf(minute), before = cells(cols, 0, r * cols)
          if (c >= 0) { yield draw('found', `Row ${r}, column ${c}: here is ${minute}, after ${r * cols + c + 1} ${r + c ? 'looks' : 'look'}. The answer is [${r}, ${c}].`, { r, c }, { gone: [...before, ...row(r, 0, c)], good: [[r, c]] }); return [r, c] }
          yield draw('look', `Row ${r}: ${cols > 1 ? `none of the ${cols} photos was` : 'its photo was not'} taken at minute ${minute}. ${r < rows - 1 ? 'Go on with the next row.' : 'That was the last row.'}`, { r }, { gone: before, now: row(r, 0, cols) })
        }
        yield draw('none', `All ${rows * cols} photos were looked at. None is from minute ${minute}, so the answer is [-1, -1].`, {}, { gone: cells(cols, 0, rows * cols) })
        return [-1, -1]
      },
      code: {
        python: `
def place_on_sheet(sheet, minute):
    for r in range(len(sheet)):               #@ rows
        for c in range(len(sheet[0])):
            if sheet[r][c] == minute:         #@ look
                return [r, c]                 #@ found
    return [-1, -1]                           #@ none
`,
        js: `
function placeOnSheet(sheet, minute) {
  for (let r = 0; r < sheet.length; r++) {    //@ rows
    for (let c = 0; c < sheet[0].length; c++) {
      if (sheet[r][c] === minute) {           //@ look
        return [r, c];                        //@ found
      }
    }
  }
  return [-1, -1];                            //@ none
}
`,
        java: `
class Solution {
  static int[] placeOnSheet(int[][] sheet, int minute) {
    for (int r = 0; r < sheet.length; r++) {  //@ rows
      for (int c = 0; c < sheet[0].length; c++) {
        if (sheet[r][c] == minute) {          //@ look
          return new int[] {r, c};            //@ found
        }
      }
    }
    return new int[] {-1, -1};                //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> placeOnSheet(const vector<vector<int>>& sheet, int minute) {
  for (int r = 0; r < (int)sheet.size(); r++) {   //@ rows
    for (int c = 0; c < (int)sheet[0].size(); c++) {
      if (sheet[r][c] == minute) {            //@ look
        return {r, c};                        //@ found
      }
    }
  }
  return {-1, -1};                            //@ none
}
`,
      },
    },
    {
      id: 'row-then-column',
      name: 'Choose the row, then search in it',
      time: 'O(log r + log c)', space: 'O(1)', growth: false,
      cost: 'About log r looks choose the row, about log c more find the column. For 300 rows of 300 photos that is 9 + 9 looks.',
      idea: [
        'The first photo of a row says when this strip begins. A minute can only stand in the last row that does not begin later than it. The first photos rise from row to row, so this row is found by halving.',
        'The row is a sorted list of its own. Halve it as well: compare the photo in the middle, and go on to its right or to its left.',
      ],
      right: 'All rows below the chosen one begin too late, so everything in them is too late. All rows above it end before the chosen one begins, so everything in them is too early. If the minute is on the sheet, it is in this one row, and halving a sorted row does not miss it.',
      use: 'When the rows lie in different places, such as one file for each day, and you know where each one begins: then you open a single one of them. It also works when the rows are not equally long.',
      views: { sheet: { type: 'grid', label: 'the sheet, what is ruled out is faint' } },
      *steps({ sheet, minute }) {
        const rows = sheet.length, cols = sheet[0].length, firsts = (a, b) => range(a, b).map((r) => [r, 0])
        const draw = (at, say, vars, tone) => ({ at, say, vars: { minute, ...vars }, sheet: { rows: sheet, tone } })
        const outside = (a, b) => [...cells(cols, 0, a * cols), ...cells(cols, (b + 1) * cols, rows * cols)]
        let top = 0, bottom = rows - 1
        yield draw('rows', `Look for minute ${minute}. First find its row. For that, only the first photo of each row counts.`, { top, bottom }, { pair: firsts(0, rows) })
        while (top < bottom) {
          const r = Math.ceil((top + bottom) / 2), x = sheet[r][0], fits = x <= minute, was = [top, bottom]
          if (fits) top = r; else bottom = r - 1
          yield draw(fits ? 'lower' : 'upper', fits ? `Row ${r} begins at ${x}, not later than ${minute}. So ${r < was[1] ? 'it is this row or one below it' : 'it can only be this row'}.` : `Row ${r} begins at ${x}, which is later than ${minute}. So it has to be a row above.`, { top, bottom, r }, { gone: outside(...was), pair: firsts(was[0], was[1] + 1), now: [[r, 0]] })
        }
        const line = sheet[top]
        let lo = 0, hi = cols - 1
        yield draw('choose', `Only row ${top} is left${rows > 1 ? ', all others begin too late or end too early' : ''}. Now halve this row, columns ${lo} to ${hi}.`, { row: top, lo, hi }, { gone: outside(top, top), pair: row(top, 0, cols) })
        while (lo <= hi) {
          const c = (lo + hi) >> 1, x = line[c], hit = x === minute, was = [lo, hi]
          if (x < minute) lo = c + 1; else hi = c - 1
          const less = x < minute, vars = hit ? { row: top, c } : { row: top, lo, hi, c }
          yield draw(hit ? 'found' : less ? 'right' : 'left', hit ? `Column ${c}: this is ${minute}. The answer is [${top}, ${c}].` : `Column ${c}: ${x} is too ${less ? 'early' : 'late'}. ${lo > hi ? 'No column is left.' : `Go on ${less ? 'to its right' : 'to its left'}.`}`, vars, { gone: [...outside(top, top), ...row(top, 0, was[0]), ...row(top, was[1] + 1, cols)], pair: row(top, was[0], was[1] + 1), [hit ? 'good' : 'now']: [[top, c]] })
          if (hit) return [top, c]
        }
        yield draw('none', `The only row that could hold minute ${minute} does not have it. The answer is [-1, -1].`, { row: top }, { gone: cells(cols, 0, rows * cols) })
        return [-1, -1]
      },
      code: {
        python: `
def place_on_sheet(sheet, minute):
    top, bottom = 0, len(sheet) - 1           #@ rows
    while top < bottom:
        r = (top + bottom + 1) // 2
        if sheet[r][0] <= minute:
            top = r                           #@ lower
        else:
            bottom = r - 1                    #@ upper
    row = sheet[top]                          #@ choose
    lo, hi = 0, len(row) - 1                  #@ choose
    while lo <= hi:
        c = (lo + hi) // 2
        if row[c] == minute:
            return [top, c]                   #@ found
        if row[c] < minute:
            lo = c + 1                        #@ right
        else:
            hi = c - 1                        #@ left
    return [-1, -1]                           #@ none
`,
        js: `
function placeOnSheet(sheet, minute) {
  let top = 0, bottom = sheet.length - 1;     //@ rows
  while (top < bottom) {
    const r = (top + bottom + 1) >> 1;
    if (sheet[r][0] <= minute) top = r;       //@ lower
    else bottom = r - 1;                      //@ upper
  }
  const row = sheet[top];                     //@ choose
  let lo = 0, hi = row.length - 1;            //@ choose
  while (lo <= hi) {
    const c = (lo + hi) >> 1;
    if (row[c] === minute) return [top, c];   //@ found
    if (row[c] < minute) lo = c + 1;          //@ right
    else hi = c - 1;                          //@ left
  }
  return [-1, -1];                            //@ none
}
`,
        java: `
class Solution {
  static int[] placeOnSheet(int[][] sheet, int minute) {
    int top = 0, bottom = sheet.length - 1;   //@ rows
    while (top < bottom) {
      int r = (top + bottom + 1) / 2;
      if (sheet[r][0] <= minute) top = r;     //@ lower
      else bottom = r - 1;                    //@ upper
    }
    int[] row = sheet[top];                   //@ choose
    int lo = 0, hi = row.length - 1;          //@ choose
    while (lo <= hi) {
      int c = (lo + hi) / 2;
      if (row[c] == minute) return new int[] {top, c};   //@ found
      if (row[c] < minute) lo = c + 1;        //@ right
      else hi = c - 1;                        //@ left
    }
    return new int[] {-1, -1};                //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> placeOnSheet(const vector<vector<int>>& sheet, int minute) {
  int top = 0, bottom = (int)sheet.size() - 1;   //@ rows
  while (top < bottom) {
    int r = (top + bottom + 1) / 2;
    if (sheet[r][0] <= minute) top = r;       //@ lower
    else bottom = r - 1;                      //@ upper
  }
  const vector<int>& row = sheet[top];        //@ choose
  int lo = 0, hi = (int)row.size() - 1;       //@ choose
  while (lo <= hi) {
    int c = (lo + hi) / 2;
    if (row[c] == minute) return {top, c};    //@ found
    if (row[c] < minute) lo = c + 1;          //@ right
    else hi = c - 1;                          //@ left
  }
  return {-1, -1};                            //@ none
}
`,
      },
    },
    {
      id: 'uncut-film',
      name: 'Search as if the film had never been cut',
      time: 'O(log(r · c))', space: 'O(1)', growth: false,
      cost: 'There are r · c places, and each look halves what is left. For 90,000 photos that is at most 17 looks. Choosing the row first needs about as many, but two searches instead of one.',
      idea: [
        'Number the photos as they lay on the uncut film: 0, 1, 2 and so on, row after row. In this order the minutes are one long sorted list, so halve it like any other.',
        'Nothing has to be glued or copied. When you want to see photo number `place`, divide by the number of columns: the quotient is its row, the remainder is its column.',
      ],
      right: 'Each full row holds as many photos as there are columns. So the quotient counts the full rows that lie before a photo, and the remainder counts the photos before it in its own row. Every number from 0 to r · c − 1 leads to exactly one cell. And because each row begins later than the one above ends, the minutes rise along these numbers, which is all that halving needs.',
      use: 'Whenever the rows are equally long and follow each other without overlapping. The division also helps with calendars, seats and pictures: anything that is one row, cut into lines.',
      views: { film: { type: 'line', label: 'the uncut film: photo numbers' }, sheet: { type: 'grid', label: 'the sheet, left the first photo number' } },
      *steps({ sheet, minute }) {
        const rows = sheet.length, cols = sheet[0].length, n = rows * cols, all = range(0, n)
        const draw = (at, say, vars, lo, hi, place, look = 'now') => {
          const inside = range(lo, hi + 1), out = all.filter((i) => i < lo || i > hi), here = place === undefined ? [] : [place]
          return { at, say, vars: { minute, ...vars }, film: { from: 0, to: n - 1, points: all, at: place === undefined ? {} : { place }, span: { open: [lo, hi] }, tone: { pair: inside, gone: out, [look]: here } }, sheet: { rows: sheet, left: range(0, rows).map((r) => `from ${r * cols}`), tone: { pair: cells(cols, lo, hi + 1), gone: [...cells(cols, 0, lo), ...cells(cols, hi + 1, n)], [look]: here.map((i) => [Math.floor(i / cols), i % cols]) } } }
        }
        let lo = 0, hi = n - 1
        yield draw('begin', `Look for minute ${minute}. Think of the ${rows === 1 ? 'row' : `${rows} rows`} as one film with the photos 0 to ${hi}. The minutes rise along it.`, { cols, lo, hi }, lo, hi)
        while (lo <= hi) {
          const place = (lo + hi) >> 1, r = Math.floor(place / cols), c = place % cols, x = sheet[r][c]
          yield draw('fold', `${lo === hi ? `Only photo ${place} is left` : `The middle of ${lo} to ${hi} is photo ${place}`}. Divide by ${cols}: ${place} / ${cols} is ${r}, remainder ${c}. So it lies in row ${r}, column ${c}.`, { lo, hi, place }, lo, hi, place)
          if (x === minute) { yield draw('found', `There stands ${x}, the minute we want. The answer is [${r}, ${c}].`, { lo, hi, place }, lo, hi, place, 'good'); return [r, c] }
          const less = x < minute
          if (less) lo = place + 1; else hi = place - 1
          yield draw(less ? 'later' : 'earlier', `There stands ${x}, too ${less ? 'early' : 'late'}. So is every photo ${less ? 'before' : 'after'} it on the film. ${lo > hi ? 'Nothing is left.' : `${places(hi - lo + 1)} left.`}`, { lo, hi, place }, lo, hi, place, 'bad')
        }
        yield draw('none', `No photo is left that could be from minute ${minute}. The answer is [-1, -1].`, {}, 0, -1)
        return [-1, -1]
      },
      code: {
        python: `
def place_on_sheet(sheet, minute):
    cols = len(sheet[0])                      #@ begin
    lo, hi = 0, len(sheet) * cols - 1         #@ begin
    while lo <= hi:
        place = (lo + hi) // 2                #@ fold
        r, c = place // cols, place % cols    #@ fold
        if sheet[r][c] == minute:
            return [r, c]                     #@ found
        if sheet[r][c] < minute:
            lo = place + 1                    #@ later
        else:
            hi = place - 1                    #@ earlier
    return [-1, -1]                           #@ none
`,
        js: `
function placeOnSheet(sheet, minute) {
  const cols = sheet[0].length;               //@ begin
  let lo = 0, hi = sheet.length * cols - 1;   //@ begin
  while (lo <= hi) {
    const place = (lo + hi) >> 1;             //@ fold
    const r = Math.floor(place / cols), c = place % cols;   //@ fold
    if (sheet[r][c] === minute) return [r, c];   //@ found
    if (sheet[r][c] < minute) lo = place + 1;   //@ later
    else hi = place - 1;                      //@ earlier
  }
  return [-1, -1];                            //@ none
}
`,
        java: `
class Solution {
  static int[] placeOnSheet(int[][] sheet, int minute) {
    int cols = sheet[0].length;               //@ begin
    int lo = 0, hi = sheet.length * cols - 1;   //@ begin
    while (lo <= hi) {
      int place = (lo + hi) / 2;              //@ fold
      int r = place / cols, c = place % cols;   //@ fold
      if (sheet[r][c] == minute) return new int[] {r, c};   //@ found
      if (sheet[r][c] < minute) lo = place + 1;   //@ later
      else hi = place - 1;                    //@ earlier
    }
    return new int[] {-1, -1};                //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> placeOnSheet(const vector<vector<int>>& sheet, int minute) {
  int cols = sheet[0].size();                 //@ begin
  int lo = 0, hi = (int)sheet.size() * cols - 1;   //@ begin
  while (lo <= hi) {
    int place = (lo + hi) / 2;                //@ fold
    int r = place / cols, c = place % cols;   //@ fold
    if (sheet[r][c] == minute) return {r, c};   //@ found
    if (sheet[r][c] < minute) lo = place + 1;   //@ later
    else hi = place - 1;                      //@ earlier
  }
  return {-1, -1};                            //@ none
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Divides by the number of rows instead of the columns',
      js: `
function placeOnSheet(sheet, minute) {
  const rows = sheet.length;
  let lo = 0, hi = rows * sheet[0].length - 1;
  while (lo <= hi) {
    const place = (lo + hi) >> 1;
    const r = Math.floor(place / rows), c = place % rows;
    if (sheet[r][c] === minute) return [r, c];
    if (sheet[r][c] < minute) lo = place + 1;
    else hi = place - 1;
  }
  return [-1, -1];
}
`,
    },
    {
      name: 'Skips the row that begins with exactly this number',
      js: `
function placeOnSheet(sheet, minute) {
  let r = 0;
  while (r + 1 < sheet.length && sheet[r + 1][0] < minute) r++;
  const c = sheet[r].indexOf(minute);
  return c < 0 ? [-1, -1] : [r, c];
}
`,
    },
    {
      name: 'Stops when a single place is left, without looking at it',
      js: `
function placeOnSheet(sheet, minute) {
  const cols = sheet[0].length;
  let lo = 0, hi = sheet.length * cols - 1;
  while (lo < hi) {
    const place = (lo + hi) >> 1;
    const r = Math.floor(place / cols), c = place % cols;
    if (sheet[r][c] === minute) return [r, c];
    if (sheet[r][c] < minute) lo = place + 1;
    else hi = place - 1;
  }
  return [-1, -1];
}
`,
    },
  ],
  mistakes: [
    { title: 'Dividing by the number of rows', text: 'What counts is how many photos lie in one row, and that is the number of columns. With a square sheet nobody notices the mix-up, with any other the search lands on the wrong photo or beside the sheet.', wrong: 'Divides by the number of rows instead of the columns', shows: { sheet: [[1, 2, 3], [4, 5, 6]], minute: 3 } },
    { title: 'Missing the first photo of a row', text: 'When you choose the row first, look for the last one that begins **not later** than the minute. With “earlier” instead, the search goes on in the row above, although the photo is at the very front of the next one.', wrong: 'Skips the row that begins with exactly this number', shows: { sheet: [[2, 6], [9, 14]], minute: 9 } },
    { title: 'Ending the loop one look too soon', text: 'As long as `lo` and `hi` stand at the same place, this place has not been looked at. The loop has to run while `lo <= hi`.', wrong: 'Stops when a single place is left, without looking at it', shows: { sheet: [[3, 5, 8]], minute: 8 } },
    { title: 'Really gluing the rows together', text: 'Copying the sheet into one long list first gives the right answer, but the copy touches all r · c photos. That costs far more than the search itself, and you might as well look at each photo.' },
  ],
  questions: [
    { q: 'What if the columns rise as well, but the rows overlap?', a: 'Then the next row begins lower than this one ends, the grid is no single list, and halving it as a whole goes wrong. The walk down from the top right corner solves that: see the problem where rows and columns rise.' },
    { q: 'How do I get from a row and a column back to the number?', a: 'Multiply instead of dividing: `row * cols + column`. Row 2, column 0 with 5 columns is photo 10.' },
    { q: 'Is one search faster than two?', a: 'Hardly. log r + log c is the same as log(r · c), so the number of looks is nearly equal. What you save is the second loop, and with it a place where a `<` can be wrong.' },
    { q: 'What if the rows are not equally long?', a: 'Then one division is no longer enough to find the row. Choose the row by its first number and search inside it, that works with rows of any length.' },
    { q: 'Where else is a grid treated as one long row?', a: 'In memory. A table such as `int a[3][5]` in C++ lies there row after row, and for each access the computer works out row · 5 + column. This order is called row-major.' },
  ],
  related: ['grid-with-sorted-rows-and-columns', 'find-a-number-in-a-sorted-list', 'k-th-smallest-in-a-sorted-grid'],
}
