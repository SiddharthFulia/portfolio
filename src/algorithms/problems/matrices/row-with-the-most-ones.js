const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const named = (rows) => ({ rows: rows.map((row) => [...row]), left: rows.map((_, r) => r), top: [...rows[0]].map((_, c) => c) })
const inRow = (r, a, b) => range(a, b).map((c) => [r, c])
const guests = (n) => (n === 0 ? 'nobody' : n === 1 ? '1 guest' : `${n} guests`)
const seats = (n) => (n === 1 ? 'one seat' : `${n} seats`)

export default {
  rank: 380,
  title: 'Row with the most ones',
  also: ['row with maximum number of 1s', 'leftmost column with a one'],
  level: 'easy',
  sections: ['binary-search'],
  tags: ['binary search', 'two pointers', 'matrix'],
  topics: ['searching', 'arrays'],
  about: 'In every row of a grid all zeros stand before the ones. Which row has the most ones? You need not look at every cell.',

  task: [
    'In a small theatre the exit is on the right. Shortly before the end all guests have moved up to it, so in every row the free seats are on the left and the taken ones on the right. In the plan `0` is a free seat and `1` a taken one.',
    'The usher opens the door for the fullest row first. If several rows are equally full, it is the one that is nearest to the stage, which has the smallest number.',
    'Return the number of this row. Rows are counted from 0. If nobody is in the theatre, return -1.',
  ],
  call: {
    name: 'fullestRow',
    takes: { plan: { type: 'string[]', label: 'Rows of seats', least: 1, upTo: 1000, most: 7 } },
    gives: 'int',
    valid({ plan }) {
      if (!plan[0].length || plan.some((row) => row.length !== plan[0].length)) return 'Seats: all rows need the same number of seats, at least one.'
      if (plan[0].length > 1000) return 'Seats: at most 1,000 seats in a row.'
      if (plan.some((row) => /[^01]/.test(row))) return 'Seats: use 0 for a free seat and 1 for a taken one.'
      if (plan.some((row) => row.includes('10'))) return 'Seats: in each row all free seats (0) have to come before the taken ones (1).'
    },
  },
  examples: [
    { in: { plan: ['000011', '001111', '000001', '001111', '000111'] }, out: 1, why: 'Rows 1 and 3 both have four guests, more than all others. Row 1 is nearer to the stage.' },
    { in: { plan: ['0001', '0000', '0111'] }, out: 2, why: 'The last row has three guests, the first one only one.' },
    { in: { plan: ['000', '000'] }, out: -1, why: 'Nobody has come, so there is no fullest row.' },
  ],
  limits: [
    { is: '1 to 1,000 rows and 1 to 1,000 seats in a row', so: 'Counting every seat means up to a million looks. That still works, but fewer than 2,000 are enough.' },
    { is: 'In each row all zeros come before the ones', so: 'One look at a seat says something about many others. If it is taken, all seats on its right are taken too.' },
  ],
  hints: [
    'You do not need every seat of a row, only the place where the taken seats begin. How do you find it quickly?',
    'You know a row with four guests. Which single seat of the next row tells you whether it is fuller?',
    'Begin in the upper right corner. What do you learn if the seat is taken, and what if it is free?',
  ],
  asks: {
    views: { plan: { type: 'grid', label: 'seats: 1 = taken, 0 = free' } },
    *steps({ plan }) {
      const draw = (say, tone = {}) => ({ say, plan: { ...named(plan), tone } })
      yield draw('Five rows of seats, row 0 is next to the stage. A 1 is a guest.')
      yield draw('In each row the guests sit together on the right. A free seat between two guests does not occur.', { good: plan.flatMap((row, r) => inRow(r, row.indexOf('1'), 6)) })
      yield draw('Rows 1 and 3 are the fullest, with four guests each.', { pair: [...inRow(1, 2, 6), ...inRow(3, 2, 6)] })
      yield draw('Of two equally full rows the one with the smaller number counts. So the answer is 1, not 3.', { good: inRow(1, 2, 6), bad: inRow(3, 2, 6) })
      yield draw('Return the number of the row, not the number of guests in it.', { good: inRow(1, 2, 6) })
    },
  },
  cases: [
    { name: 'One taken seat', in: { plan: ['1'] } },
    { name: 'One free seat', in: { plan: ['0'] } },
    { name: 'Everything taken', in: { plan: ['111', '111', '111'] } },
    { name: 'Nobody in four rows', in: { plan: ['00', '00', '00', '00'] } },
    { name: 'A single guest in the last row', in: { plan: ['0000', '0000', '0001'] } },
    { name: 'One more guest in each row', in: { plan: ['0001', '0011', '0111', '1111'] } },
    { name: 'One guest less in each row', in: { plan: ['1111', '0111', '0011', '0001'] } },
    { name: 'All rows equally full', in: { plan: ['00011', '00011', '00011'] } },
    { name: 'A single column', in: { plan: ['0', '1', '0', '1'] } },
    { name: 'Full only at the end', in: { plan: ['00001', '00000', '00111', '00011', '11111'] } },
  ],
  large: [100, 1000],
  random(r, n) {
    const rows = n ?? r.int(1, 5), cols = n ?? r.int(1, 6), most = r.pick([cols, Math.ceil(cols / 2), n ? cols : 0])
    return { plan: r.list(rows, () => { const k = r.int(0, most); return '0'.repeat(cols - k) + '1'.repeat(k) }) }
  },
  worst: (n) => ({ plan: range(0, n).map((r) => '0'.repeat(n - 1 - r) + '1'.repeat(r + 1)) }),

  approaches: [
    {
      id: 'count-every-row',
      name: 'Count the guests in every row',
      time: 'O(r · c)', space: 'O(1)',
      cost: 'With r rows and c seats in each: every seat is looked at once, taken or not.',
      idea: [
        'Go through the rows from the stage backwards and count the ones in each. Remember the largest number so far and the row it belongs to.',
        'Only a row with more guests takes over. A row with the same number does not, and that way the first of several equally full rows stays.',
      ],
      right: 'Every row is counted, so the largest number is found. The remembered row changes only when a number is really larger. So among equal rows it is the first one that set the record.',
      use: 'When the ones may stand anywhere in a row. Then nothing faster is possible.',
      views: { plan: { type: 'grid', label: 'seats: 1 = taken, 0 = free' } },
      *steps({ plan }) {
        let best = -1, most = 0
        const draw = (at, say, tone, vars = {}) => ({ at, say, vars: { ...vars, best, most }, plan: { ...named(plan), tone } }), top = () => (best < 0 ? [] : inRow(best, plan[0].length - most, plan[0].length))
        yield draw('begin', 'No row is counted. The best row is -1, for the case that nobody is there.', {})
        for (const [r, row] of plan.entries()) {
          const n = [...row].filter((x) => x === '1').length, old = most, before = best, tone = { kept: top(), pair: inRow(r, 0, row.length), now: inRow(r, row.length - n, row.length) }
          if (n > most) { most = n; best = r }
          yield draw(['count', ...(n ? ['guest'] : []), ...(n > old ? ['better'] : [])], `Row ${r}: all ${seats(row.length).replace('all one seat', 'one seat')} looked at, ${guests(n)}. ${n > old ? (before < 0 ? 'The first row with guests is the best so far.' : `More than ${old}, so this is the best row now.`) : n === old && n ? `As many as in row ${before}, but not more. Row ${before} stays, it is nearer to the stage.` : before < 0 ? 'There is no best row yet.' : `Row ${before} with ${old} stays the best.`}`, tone, { r, count: n })
        }
        yield draw('done', best < 0 ? 'No row has a guest. The answer is -1.' : `All rows are counted. The fullest is row ${best} with ${guests(most)}.`, { good: top() })
        return best
      },
      code: {
        python: `
def fullest_row(plan):
    best, most = -1, 0                                  #@ begin
    for r, row in enumerate(plan):
        count = 0
        for seat in row:
            if seat == "1":                             #@ count
                count += 1                              #@ guest
        if count > most:
            best, most = r, count                       #@ better
    return best                                         #@ done
`,
        js: `
function fullestRow(plan) {
  let best = -1, most = 0;                              //@ begin
  for (let r = 0; r < plan.length; r++) {
    let count = 0;
    for (const seat of plan[r]) {
      if (seat === "1") count++;                        //@ count guest
    }
    if (count > most) {
      best = r;                                         //@ better
      most = count;                                     //@ better
    }
  }
  return best;                                          //@ done
}
`,
        java: `
class Solution {
  static int fullestRow(String[] plan) {
    int best = -1, most = 0;                                //@ begin
    for (int r = 0; r < plan.length; r++) {
      int count = 0;
      for (int c = 0; c < plan[r].length(); c++) {
        if (plan[r].charAt(c) == '1') count++;              //@ count guest
      }
      if (count > most) {
        best = r;                                           //@ better
        most = count;                                       //@ better
      }
    }
    return best;                                            //@ done
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int fullestRow(const vector<string>& plan) {
  int best = -1, most = 0;                                  //@ begin
  for (int r = 0; r < (int)plan.size(); r++) {
    int count = 0;
    for (char seat : plan[r]) {
      if (seat == '1') count++;                             //@ count guest
    }
    if (count > most) {
      best = r;                                             //@ better
      most = count;                                         //@ better
    }
  }
  return best;                                              //@ done
}
`,
      },
    },
    {
      id: 'search-the-first-guest',
      name: 'Search the first guest in each row',
      time: 'O(r · log c)', space: 'O(1)',
      cost: 'One look halves the part of a row that is still open. A row with 1,000 seats takes about 10 looks in place of 1,000.',
      idea: [
        'The guests of a row sit together at its right end. So their number follows from one single place: where the first of them sits. Behind it everything is taken.',
        'Find it by halving. Look at the seat in the middle of the part that is still open. If it is taken, the first guest sits there or further left. If it is free, the first guest sits further right. Go on until the part is empty.',
      ],
      right: 'Everything on the left of the open part is free, and everything from its right end on is taken. This holds at the start and after every look. When the open part is empty, the two meet, and there the first guest sits. If the row is empty, this is the place behind its end.',
      use: 'When you want to know the number of guests of every row, and rows are long.',
      views: { plan: { type: 'grid', label: 'seats, blue = still open' } },
      *steps({ plan }) {
        const cols = plan[0].length
        let best = -1, most = 0
        const draw = (at, say, tone, vars = {}) => ({ at, say, vars: { ...vars, best, most }, plan: { ...named(plan), tone } })
        for (const [r, row] of plan.entries()) {
          let lo = 0, hi = cols, first = true
          while (lo < hi) {
            const mid = (lo + hi) >> 1, taken = row[mid] === '1', tone = { pair: inRow(r, lo, hi), gone: [...inRow(r, 0, lo), ...inRow(r, hi, cols)], now: [[r, mid]] }, was = { r, lo, hi, mid }
            if (taken) hi = mid; else lo = mid + 1
            yield draw(taken ? ['look', 'left'] : ['look', 'right'], `${first ? `Row ${r}: where does the first guest sit? ` : ''}Column ${mid} is ${taken ? `taken${mid < cols - 1 ? ', so all seats on its right are too' : ''}. The first guest sits here or further left.` : `free${mid ? ', so all seats on its left are too' : ''}. The first guest can only sit further right.`}`, tone, was)
            first = false
          }
          const n = cols - lo, old = most, before = best
          if (n > most) { most = n; best = r }
          yield draw(n > old ? ['count', 'better'] : 'count', `${n ? `The first guest of row ${r} sits in column ${lo}. That makes ${cols} − ${lo} = ${n}` : `Row ${r} has no guest`}. ${n > old ? (before < 0 ? 'This is the best row so far.' : `More than ${old}, so this is the best row now.`) : before < 0 ? 'There is no best row yet.' : `Not more than ${old}, so row ${before} stays.`}`, { gone: inRow(r, 0, lo), [n > old ? 'good' : 'kept']: inRow(r, lo, cols) }, { r })
        }
        yield draw('done', best < 0 ? 'No row has a guest. The answer is -1.' : `The fullest is row ${best} with ${guests(most)}.`, { good: best < 0 ? [] : inRow(best, cols - most, cols) })
        return best
      },
      code: {
        python: `
def fullest_row(plan):
    cols = len(plan[0])
    best, most = -1, 0
    for r, row in enumerate(plan):
        lo, hi = 0, cols
        while lo < hi:
            mid = (lo + hi) // 2                        #@ look
            if row[mid] == "1":
                hi = mid                                #@ left
            else:
                lo = mid + 1                            #@ right
        count = cols - lo                               #@ count
        if count > most:
            best, most = r, count                       #@ better
    return best                                         #@ done
`,
        js: `
function fullestRow(plan) {
  const cols = plan[0].length;
  let best = -1, most = 0;
  for (let r = 0; r < plan.length; r++) {
    let lo = 0, hi = cols;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;                       //@ look
      if (plan[r][mid] === "1") hi = mid;               //@ left
      else lo = mid + 1;                                //@ right
    }
    const count = cols - lo;                            //@ count
    if (count > most) {
      best = r;                                         //@ better
      most = count;                                     //@ better
    }
  }
  return best;                                          //@ done
}
`,
        java: `
class Solution {
  static int fullestRow(String[] plan) {
    int cols = plan[0].length(), best = -1, most = 0;
    for (int r = 0; r < plan.length; r++) {
      int lo = 0, hi = cols;
      while (lo < hi) {
        int mid = (lo + hi) / 2;                            //@ look
        if (plan[r].charAt(mid) == '1') hi = mid;           //@ left
        else lo = mid + 1;                                  //@ right
      }
      int count = cols - lo;                                //@ count
      if (count > most) {
        best = r;                                           //@ better
        most = count;                                       //@ better
      }
    }
    return best;                                            //@ done
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int fullestRow(const vector<string>& plan) {
  int cols = plan[0].size(), best = -1, most = 0;
  for (int r = 0; r < (int)plan.size(); r++) {
    int lo = 0, hi = cols;
    while (lo < hi) {
      int mid = (lo + hi) / 2;                              //@ look
      if (plan[r][mid] == '1') hi = mid;                    //@ left
      else lo = mid + 1;                                    //@ right
    }
    int count = cols - lo;                                  //@ count
    if (count > most) {
      best = r;                                             //@ better
      most = count;                                         //@ better
    }
  }
  return best;                                              //@ done
}
`,
      },
    },
    {
      id: 'staircase-from-the-corner',
      name: 'Walk like a staircase from the corner',
      time: 'O(r + c)', space: 'O(1)',
      cost: 'Every look leads one row down or one seat to the left. There are r rows and c columns, so after at most r + c looks the walk is over.',
      idea: [
        'Exact numbers are not needed, only the question whether a row beats the best one so far. For that a single seat is enough: the one just left of where the guests of the best row begin.',
        'Begin in the upper right corner. If the seat is taken, this row is the best so far. Go one seat to the left, because from now on only a fuller row is of interest. If the seat is free, this row is not fuller. Go down to the next one.',
        'The walk ends below the last row or beyond the left edge.',
      ],
      right: 'Let c be the present column. The best row has all its seats behind column c taken, and every row passed before is free at column c, so none has more guests. A free seat shows the same for the present row. A taken one shows that it has one guest more, so it becomes the best.',
      use: 'The best way for this question. The same walk finds a number in a grid whose rows and columns are sorted.',
      views: { plan: { type: 'grid', label: 'seats, the arrows show the walk' } },
      *steps({ plan }) {
        const rows = plan.length, cols = plan[0].length, path = [], arrows = []
        let r = 0, c = cols - 1, best = -1, looks = 0
        const draw = (at, say, tone, vars = {}) => ({ at, say, vars: { ...vars, best }, plan: { ...named(plan), tone, arrows: [...arrows] } })
        yield draw('begin', 'Begin in the upper right corner. Look for a row that is taken there.', { now: [[0, cols - 1]] }, { r, c })
        while (r < rows && c >= 0) {
          const here = [r, c], taken = plan[r][c] === '1', old = best, was = { r, c }, seen = [...path]
          looks++
          path.push(here)
          let say
          if (taken) {
            best = r; c--
            say = `Row ${r}, column ${here[1]} is taken. ${old === r ? `Row ${r} has one guest more than counted so far.` : old < 0 ? `Row ${r} has at least one guest and is the best so far.` : `Row ${r} beats row ${old}, which is free here.`} ${c < 0 ? 'No seat is left, no row can be fuller.' : 'Go left.'}`
          } else {
            r++
            say = `Row ${here[0]}, column ${here[1]} is free. ${old < 0 ? `So all of row ${here[0]} is empty.` : old === here[0] ? `So all guests of row ${old} are counted.` : `So row ${here[0]} is not fuller than row ${old}. The rest of it does not matter.`} ${r < rows ? 'Go down.' : 'There is no further row.'}`
          }
          yield draw(taken ? ['taken', 'left'] : 'down', say, { kept: seen, [taken ? 'good' : 'bad']: [here] }, was)
          if (r < rows && c >= 0) arrows.push([here, [r, c]])
        }
        const list = best < 0 ? [] : inRow(best, c + 1, cols)
        yield draw('done', best < 0 ? 'The walk is over and no seat was taken. The answer is -1.' : `The walk is over after ${looks === 1 ? 'one look' : `${looks} looks`} at ${rows * cols === 1 ? 'one seat' : `${rows * cols} seats`}. The fullest is row ${best}.`, { kept: path.filter(([y, x]) => !list.some(([a, b]) => a === y && b === x)), good: list })
        return best
      },
      code: {
        python: `
def fullest_row(plan):
    r, c = 0, len(plan[0]) - 1                          #@ begin
    best = -1
    while r < len(plan) and c >= 0:
        if plan[r][c] == "1":
            best = r                                    #@ taken
            c -= 1                                      #@ left
        else:
            r += 1                                      #@ down
    return best                                         #@ done
`,
        js: `
function fullestRow(plan) {
  let r = 0, c = plan[0].length - 1;                    //@ begin
  let best = -1;
  while (r < plan.length && c >= 0) {
    if (plan[r][c] === "1") {
      best = r;                                         //@ taken
      c--;                                              //@ left
    } else {
      r++;                                              //@ down
    }
  }
  return best;                                          //@ done
}
`,
        java: `
class Solution {
  static int fullestRow(String[] plan) {
    int r = 0, c = plan[0].length() - 1;                    //@ begin
    int best = -1;
    while (r < plan.length && c >= 0) {
      if (plan[r].charAt(c) == '1') {
        best = r;                                           //@ taken
        c--;                                                //@ left
      } else {
        r++;                                                //@ down
      }
    }
    return best;                                            //@ done
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int fullestRow(const vector<string>& plan) {
  int r = 0, c = (int)plan[0].size() - 1;                   //@ begin
  int best = -1;
  while (r < (int)plan.size() && c >= 0) {
    if (plan[r][c] == '1') {
      best = r;                                             //@ taken
      c--;                                                  //@ left
    } else {
      r++;                                                  //@ down
    }
  }
  return best;                                              //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the last of several equally full rows',
      js: `
function fullestRow(plan) {
  let best = -1, most = 1;
  plan.forEach((row, r) => { const count = row.split('1').length - 1; if (count >= most) { best = r; most = count; } });
  return best;
}
`,
    },
    {
      name: 'Names row 0 when nobody is there',
      js: `
function fullestRow(plan) {
  let best = 0, most = 0;
  plan.forEach((row, r) => { const count = row.split('1').length - 1; if (count > most) { best = r; most = count; } });
  return best;
}
`,
    },
    {
      name: 'Returns the number of guests, not the row',
      js: `
function fullestRow(plan) {
  return Math.max(...plan.map((row) => row.split('1').length - 1)) || -1;
}
`,
    },
    {
      name: 'Counts the rows from 1',
      js: `
function fullestRow(plan) {
  let best = -1, most = 0;
  plan.forEach((row, r) => { const count = row.split('1').length - 1; if (count > most) { best = r + 1; most = count; } });
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Letting an equal row take over', text: 'If the comparison is `>=`, the last of several equally full rows wins. The task wants the first one, so only a really larger number may change the best row.', wrong: 'Takes the last of several equally full rows', shows: { plan: ['01', '01'] } },
    { title: 'Beginning with row 0 as the best', text: 'In an empty theatre nothing ever beats it, and row 0 is returned although nobody sits there. Begin with -1.', wrong: 'Names row 0 when nobody is there', shows: { plan: ['0', '0'] } },
    { title: 'Mixing up the row and its number of guests', text: 'You need both while you search, but only the row is asked for. Two variables with clear names help.', wrong: 'Returns the number of guests, not the row', shows: { plan: ['011', '001'] } },
    { title: 'Beginning the staircase in the wrong corner', text: 'In the upper left corner a free seat tells you nothing: the row could be empty or nearly full. In the upper right corner each look rules out a row or a column.' },
    { title: 'Going back to the right in a new row', text: 'After going down stay in the same column. Everything on its right is of no interest any more, because the best row is taken there anyway.' },
  ],
  questions: [
    { q: 'Why is one look per row enough in the staircase, apart from the steps to the left?', a: 'The only question for a new row is whether it has more guests than the best one. That is the case exactly if the next seat to the left is taken too. All other seats of the row do not change the answer.' },
    { q: 'What if the ones stand on the left?', a: 'Mirror everything. Begin in the upper left corner and go right when a seat is taken, down when it is free.' },
    { q: 'Is there a version of the walk that begins at the bottom?', a: 'Yes, from the lower right corner upwards. But then you get the last of the equally full rows. To get the first one, let a row also take over if its seat is taken where the guests of the best row begin, and go on up to row 0, even if the best row is completely full.' },
    { q: 'When is halving better than the staircase?', a: 'If there are few rows with very many seats. For 3 rows with a million seats halving needs about 60 looks. The staircase may have to go a million seats to the left.' },
  ],
  related: ['find-a-number-in-a-sorted-list', 'first-and-last-place-of-a-value', 'where-would-it-be-inserted'],
}
