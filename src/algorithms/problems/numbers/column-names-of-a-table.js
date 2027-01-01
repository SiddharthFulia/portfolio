const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const nameOf = (n) => { let name = ''; while (n > 0) { n--; name = LETTERS[n % 26] + name; n = Math.floor(n / 26) } return name }
const count = (n) => n.toLocaleString('en-US')

// Some columns of the table side by side, the number above and the name below. '…' stands for those left out
const strip = (list, tone = {}, names = {}) => ({ rows: [list.map((n) => (n === '…' ? '…' : names[n] ?? nameOf(n)))], top: list.map((n) => (n === '…' ? '' : String(n))), tone: Object.fromEntries(Object.entries(tone).map(([k, all]) => [k, all.map((n) => [0, list.indexOf(n)])])) })
// All columns in rows of 26. The row says what stands in front of the last letter
function rowsOf26(n, tones = {}) {
  const r = Math.floor((n - 1) / 26), k = (n - 1) % 26
  const shown = r > 2 ? [0, r - 1, r, r + 1] : range(0, r + 2), places = k < 2 ? [0, 1, 2, null, 25] : k > 23 ? [0, 1, null, 24, 25] : [0, null, k, null, 25]
  const at = (x) => [shown.indexOf(Math.floor((x - 1) / 26)), places.indexOf((x - 1) % 26)]
  return { rows: shown.map((line) => places.map((p) => (p === null ? '…' : line * 26 + p + 1))), left: shown.map((line) => (line ? `${nameOf(line)} +` : 'alone')), top: places.map((p) => (p === null ? '' : LETTERS[p])), tone: Object.fromEntries(Object.entries(tones).map(([name, list]) => [name, list.map((x) => (x === 'row' ? places.map((_, c) => [at(n)[0], c]) : [at(x)])).flat()])) }
}

export default {
  rank: 652,
  title: 'Column names of a table',
  known: ['bijective numeration'],
  also: ['excel sheet column title', 'spreadsheet column name', 'number to letters', 'base 26 without a zero'],
  level: 'easy',
  sections: ['strings'],
  tags: ['maths', 'digit by digit', 'remainders'],
  topics: [],
  about: 'The columns of a table are called A to Z, then AA, AB and so on. Which name belongs to a given column number?',

  task: [
    'In many table programs the columns have letters for names. The first 26 are called A to Z. Then the names get two letters: AA, AB, AC up to AZ, then BA, BB and so on up to ZZ. After that come three letters: AAA, AAB and so on.',
    'The columns are counted from 1. You get the number `n` of a column. Return its name in capital letters.',
  ],
  call: {
    name: 'columnName',
    takes: { n: { type: 'long', label: 'Column number', min: 1, max: 1000000000000000, most: 9999 } },
    gives: 'string',
  },
  examples: [
    { in: { n: 52 }, out: 'AZ', why: '1 to 26 are the names with one letter. Then 26 names begin with an A, from AA to AZ, and AZ is the last of them.' },
    { in: { n: 27 }, out: 'AA', why: 'Z is column 26. The next name needs two letters, and the first of those is AA.' },
    { in: { n: 26 }, out: 'Z', why: 'The last name with a single letter.' },
    { in: { n: 703 }, out: 'AAA', why: 'There are 26 names with one letter and 676 with two, together 702.' },
  ],
  limits: [
    { is: 'n from 1 to 1,000,000,000,000,000', so: 'Going through all names would take days. The name itself is short: even the largest number needs only 11 letters.' },
  ],
  hints: [
    'What happens to AZ when you go one column further? And to ZZ? It is like a counter whose wheels show letters.',
    'Write the numbers in rows of 26, so that all names in a column end with the same letter. What do the names in a row have in common?',
    'Dividing 52 by 26 leaves 0, but no letter stands for 0. By how much do you have to shift the numbers so that every row fits?',
  ],
  asks: {
    views: { strip: { type: 'grid', label: 'columns of the table: number and name' } },
    *steps() {
      yield { say: 'The first 26 columns are named with the letters from A to Z.', strip: strip([1, 2, 3, '…', 25, 26]) }
      yield { say: 'Then the letters are used up. Column 27 is called AA, column 28 is AB.', strip: strip([25, 26, 27, 28, 29, '…'], { now: [27, 28] }) }
      yield { say: 'Column 27 is not called A0. There is no zero among the letters.', strip: strip([25, 26, 27, 28, 29, '…'], { bad: [27] }, { 27: 'A0' }) }
      yield { say: 'Column 52 is the last one that begins with A. The next name is BA.', strip: strip([50, 51, 52, 53, 54, '…'], { now: [52], pair: [53] }) }
      yield { say: 'So for n = 52 return the text “AZ”.', strip: strip([50, 51, 52, 53, 54, '…'], { good: [52] }) }
    },
  },
  cases: [
    { name: 'The first column', in: { n: 1 } },
    { name: 'Behind AZ', in: { n: 53 } },
    { name: 'The last with two letters', in: { n: 702 } },
    { name: 'Two different letters', in: { n: 80 } },
    { name: 'Two Z at the end', in: { n: 1378 } },
    { name: 'The last with three letters', in: { n: 18278 } },
    { name: 'The first with four letters', in: { n: 18279 } },
    { name: 'One below a million', in: { n: 999999 } },
  ],
  large: [1000000, 1000000000000000],
  random: (r, n) => ({ n: n ? r.int(Math.ceil(n * 0.9), n) : r.pick([r.int(1, 60), 26 * r.int(1, 60), r.int(600, 2000)]) }),
  worst: (n) => ({ n }),

  approaches: [
    {
      id: 'name-after-name',
      name: 'Count on, name after name',
      time: 'O(n)', space: 'O(log n)',
      cost: 'One step for each column before the wanted one. Only every 26th step touches more than one letter.',
      idea: ['Do it like the counter in a car. The last letter moves on by one each time. When it stands at Z, it goes back to A, and the letter in front of it moves on. If there is no letter in front, a new A is put there.'],
      right: 'The names are made in exactly the order in which the columns stand: first all endings from A to Z, then the next letter in front. So after `n` steps the name of column `n` is there. No name is left out and none comes twice.',
      use: 'When you need the names of all columns from the first one on, for example for the head of a table.',
      views: { strip: { type: 'grid', label: 'number and name' } },
      *steps({ n }) {
        const stops = [...new Set([1, 2, 26, 27, 28, 52, 53, 702, 703, n])].filter((x) => x <= n).sort((a, b) => a - b)
        for (const x of stops) {
          const name = nameOf(x), before = nameOf(x - 1), list = x < 3 ? [1, 2, 3, 4, 5, '…'] : [...range(x - 3, x + 1), ...(x < n ? ['…'] : [])]
          const zs = before.length - before.replace(/Z+$/, '').length, turned = zs && x > 1, longer = name.length > before.length
          const far = !stops.includes(x - 1)
          yield {
            at: x === 1 || longer ? ['longer', ...(turned ? ['back'] : [])] : turned ? ['back', 'next'] : 'next',
            say: x === 1 ? 'Begin with nothing. Column 1 gets the first letter, A.' : longer ? `After ${before} the ${zs > 1 ? `letters go` : 'letter goes'} back to A. Nothing stands in front, so a new A comes there: ${name}.` : turned ? `After ${before} the last letter goes back to A, and the one in front moves on: ${name}.` : far ? `Go on like this, up to column ${count(x)}: ${name}.` : `The last letter moves on: column ${count(x)} is ${name}.`,
            vars: { column: x, name }, strip: strip(list, { now: [x], ...(x > 2 && { kept: range(x - 3, x) }), ...(x === 2 && { kept: [1] }) }),
          }
        }
        yield { at: 'end', say: `Column ${count(n)} is reached after ${count(n)} ${n > 1 ? 'steps' : 'step'}. Its name is ${nameOf(n)}.`, vars: { column: n, name: nameOf(n) }, strip: strip(range(Math.max(1, n - 3), n + 1), { good: [n] }) }
        return nameOf(n)
      },
      code: {
        python: `
def column_name(n):
    letters = []
    for _ in range(n):
        i = len(letters) - 1
        while i >= 0 and letters[i] == "Z":
            letters[i] = "A"                 #@ back
            i -= 1
        if i >= 0:
            letters[i] = chr(ord(letters[i]) + 1)   #@ next
        else:
            letters.insert(0, "A")           #@ longer
    return "".join(letters)                  #@ end
`,
        js: `
function columnName(n) {
  const places = [];
  for (let k = 0; k < n; k++) {
    let i = places.length - 1;
    while (i >= 0 && places[i] === 25) {
      places[i] = 0;                         //@ back
      i--;
    }
    if (i >= 0) places[i]++;                 //@ next
    else places.unshift(0);                  //@ longer
  }
  return places.map((p) => String.fromCharCode(65 + p)).join("");   //@ end
}
`,
        java: `
class Solution {
  static String columnName(long n) {
    StringBuilder name = new StringBuilder();
    for (long k = 0; k < n; k++) {
      int i = name.length() - 1;
      while (i >= 0 && name.charAt(i) == 'Z') {
        name.setCharAt(i, 'A');              //@ back
        i--;
      }
      if (i >= 0) name.setCharAt(i, (char) (name.charAt(i) + 1));   //@ next
      else name.insert(0, 'A');              //@ longer
    }
    return name.toString();                  //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string columnName(long long n) {
  string name;
  for (long long k = 0; k < n; k++) {
    int i = (int)name.size() - 1;
    while (i >= 0 && name[i] == 'Z') {
      name[i] = 'A';                         //@ back
      i--;
    }
    if (i >= 0) name[i]++;                   //@ next
    else name = "A" + name;                  //@ longer
  }
  return name;                               //@ end
}
`,
      },
    },
    {
      id: 'length-first',
      name: 'Find the number of letters first',
      time: 'O(log n)', space: 'O(log n)',
      cost: 'Each further letter gives 26 times as many names. So after at most 11 subtractions the length is known, and then each letter costs one division.',
      idea: [
        'There are 26 names with one letter, 676 with two, 17,576 with three. Subtract these groups one after the other until the number no longer reaches the end of a group. Now you know how many letters the name has, and at which place in its group it stands.',
        'Inside a group everything is easy: AA, AB, AC … is the same as 00, 01, 02 …, only with 26 digits instead of 10. Here the A really is a zero. So write the place, counted from 0, with 26 digits and fill up with A in front.',
      ],
      right: 'All names of one length stand together, and shorter ones come first. So subtracting the shorter groups gives the place inside the right group. There every row of letters occurs exactly once, in the order of numbers with 26 digits. So the place written that way is the name.',
      use: 'When you want to know how long the name gets, or how many columns fit with three letters.',
      views: { groups: { type: 'grid', label: 'names by their number of letters' }, name: { type: 'row', label: 'name', index: false } },
      *steps({ n }) {
        const groups = [1, 2, 3].map((k) => [nameOf((26 ** k - 1) / 25), '…', 'Z'.repeat(k), 26 ** k])
        const table = (tone) => ({ rows: groups, left: ['1', '2', '3'], top: ['first', '', 'last', 'names'], tone })
        const lit = (r, tone, all = {}) => table({ gone: range(0, r).flatMap((x) => range(0, 4).map((c) => [x, c])), [tone]: range(0, 4).map((c) => [r, c]), ...all })
        let rest = n - 1, size = 26, length = 1
        yield { at: 'begin', say: `Count from 0 instead of 1. Then column ${n} has place ${rest}: so many columns stand before it.`, vars: { rest, length }, groups: table({}), name: { cells: '' } }
        while (rest >= size) {
          rest -= size
          yield { at: 'longer', say: `${rest + size} is not below ${size}, so the name has more than ${length === 1 ? 'one letter' : `${length} letters`}. Leave these ${size} names behind: ${rest} remain.`, vars: { rest, length: length + 1 }, groups: lit(length - 1, 'bad'), name: { cells: '' } }
          size *= 26
          length++
        }
        const cells = Array(length).fill('')
        yield { at: 'fits', say: `${rest} is below ${size}. The name has ${['', 'one letter', 'two letters', 'three letters'][length] ?? `${length} letters`}, and it is number ${rest} of its group, with ${'A'.repeat(length)} as number 0.`, vars: { rest, length }, groups: lit(length - 1, 'good'), name: { cells: [...cells] } }
        for (let i = length - 1; i >= 0; i--) {
          const k = rest % 26, before = rest
          cells[i] = LETTERS[k]
          rest = Math.floor(rest / 26)
          yield { at: 'letter', say: `${before} is ${rest} · 26 + ${k}. ${k ? `The letter with number ${k} is ${LETTERS[k]}, if A is 0.` : 'Number 0 is the letter A.'}`, vars: { rest, length }, name: { cells: [...cells], tone: { now: [i], kept: range(i + 1, length) } } }
        }
        yield { at: 'end', say: `${length === 1 ? 'The letter is' : length === 2 ? 'Both letters are' : `All ${length} letters are`} there: ${cells.join('')}.`, vars: { rest, length }, name: { cells: [...cells], tone: { good: range(0, length) } } }
        return cells.join('')
      },
      code: {
        python: `
def column_name(n):
    rest, size, length = n - 1, 26, 1        #@ begin
    while rest >= size:                      #@ fits
        rest -= size                         #@ longer
        size *= 26                           #@ longer
        length += 1                          #@ longer
    name = ""
    for _ in range(length):
        name = chr(ord("A") + rest % 26) + name   #@ letter
        rest //= 26
    return name                              #@ end
`,
        js: `
function columnName(n) {
  let rest = n - 1, size = 26, length = 1;   //@ begin
  while (rest >= size) {                     //@ fits
    rest -= size;                            //@ longer
    size *= 26;                              //@ longer
    length++;                                //@ longer
  }
  let name = "";
  for (let i = 0; i < length; i++) {
    name = String.fromCharCode(65 + (rest % 26)) + name;   //@ letter
    rest = Math.floor(rest / 26);
  }
  return name;                               //@ end
}
`,
        java: `
class Solution {
  static String columnName(long n) {
    long rest = n - 1, size = 26;            //@ begin
    int length = 1;                          //@ begin
    while (rest >= size) {                   //@ fits
      rest -= size;                          //@ longer
      size *= 26;                            //@ longer
      length++;                              //@ longer
    }
    StringBuilder name = new StringBuilder();
    for (int i = 0; i < length; i++) {
      name.append((char) ('A' + rest % 26)); //@ letter
      rest /= 26;
    }
    return name.reverse().toString();        //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string columnName(long long n) {
  long long rest = n - 1, size = 26;         //@ begin
  int length = 1;                            //@ begin
  while (rest >= size) {                     //@ fits
    rest -= size;                            //@ longer
    size *= 26;                              //@ longer
    length++;                                //@ longer
  }
  string name;
  for (int i = 0; i < length; i++) {
    name = char('A' + rest % 26) + name;     //@ letter
    rest /= 26;
  }
  return name;                               //@ end
}
`,
      },
    },
    {
      id: 'one-back-then-divide',
      name: 'Go one back, then divide by 26',
      time: 'O(log n)', space: 'O(log n)',
      cost: 'One round for each letter of the name. Even for the largest number that is 11 rounds.',
      idea: [
        'Put all columns into rows of 26. In each row the last letters run from A to Z. In front of them stands nothing in the first row, A in the second, B in the third. So the part in front is again a column name: that of the number of rows before.',
        'But 26 has to stand at the end of its row, not at the beginning of the next one. That is why you go one back before you divide: `n - 1` divided by 26 gives the full rows before, and the remainder says how far to go in this row, with 0 for A and 25 for Z. Then do the same with the number of rows, until it is 0.',
      ],
      right: [
        'Normal numbers have a digit 0, and it makes room: after 9 comes 10. Here the letters stand for 1 to 26, and there is no 0. So the numbers 1 to 26 have to stay together, and going one back turns them into the remainders 0 to 25.',
        'Before column `n` there are `(n - 1) / 26` full rows. The first of them has nothing in front, so the row after `r` full ones has the name of column `r` in front. That is a smaller number of the same kind, so the same step gives the next letter.',
      ],
      use: 'Always, when a single name is wanted. It is the shortest way, as long as you do not forget to go one back in each round.',
      views: { table: { type: 'grid', label: 'all columns in rows of 26' }, name: { type: 'row', label: 'name, from the last letter on', index: false } },
      *steps({ n }) {
        const total = nameOf(n).length, cells = Array(total).fill('')
        let left = n, i = total
        if (n % 26 === 0) yield { at: 'more', say: `${n} divided by 26 is ${n / 26} and leaves 0. But no letter stands for 0, so dividing at once leads nowhere.`, vars: { n }, table: rowsOf26(n, { bad: [n] }), name: { cells: [...cells] } }
        else yield { at: 'more', say: `Column ${n} stands somewhere in these rows. The last letter runs from A to Z in each of them.`, vars: { n }, table: rowsOf26(n, { now: [n] }), name: { cells: [...cells] } }
        while (left > 0) {
          const now = left, k = (now - 1) % 26, r = Math.floor((now - 1) / 26)
          i--
          cells[i] = LETTERS[k]
          yield { at: ['back', 'letter'], say: `One back from ${now} is ${now - 1}, and that is ${r} · 26 + ${k}. ${k ? `So go ${k} ${k === 1 ? 'place' : 'places'} on from A: the letter is ${LETTERS[k]}` : 'So stay at the A'}.`, vars: { n: now - 1 }, table: rowsOf26(now, { pair: ['row'], now: [now] }), name: { cells: [...cells], tone: { now: [i], kept: range(i + 1, total) } } }
          left = r
          yield { at: 'rows', say: r ? `${r === 1 ? '1 full row comes' : `${r} full rows come`} before it. So the part in front of ${cells.slice(i).join('')} is the name of column ${r}.` : 'No full row comes before it, so nothing stands in front.', vars: { n: r }, ...(r && { table: rowsOf26(r, { now: [r] }) }), name: { cells: [...cells], tone: { kept: range(i, total) } } }
        }
        yield { at: 'end', say: `Column ${n} is called ${cells.join('')}.`, vars: { n: 0 }, table: rowsOf26(n, { good: [n] }), name: { cells: [...cells], tone: { good: range(0, total) } } }
        return cells.join('')
      },
      code: {
        python: `
def column_name(n):
    name = ""
    while n > 0:                             #@ more
        n -= 1                               #@ back
        name = chr(ord("A") + n % 26) + name #@ letter
        n //= 26                             #@ rows
    return name                              #@ end
`,
        js: `
function columnName(n) {
  let name = "";
  while (n > 0) {                            //@ more
    n--;                                     //@ back
    name = String.fromCharCode(65 + (n % 26)) + name;   //@ letter
    n = Math.floor(n / 26);                  //@ rows
  }
  return name;                               //@ end
}
`,
        java: `
class Solution {
  static String columnName(long n) {
    StringBuilder name = new StringBuilder();
    while (n > 0) {                          //@ more
      n--;                                   //@ back
      name.insert(0, (char) ('A' + n % 26)); //@ letter
      n /= 26;                               //@ rows
    }
    return name.toString();                  //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string columnName(long long n) {
  string name;
  while (n > 0) {                            //@ more
    n--;                                     //@ back
    name = char('A' + n % 26) + name;        //@ letter
    n /= 26;                                 //@ rows
  }
  return name;                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Writes Z for the remainder 0, but leaves the front as it is',
      js: `
function columnName(n) {
  let name = "";
  while (n > 0) {
    const rest = n % 26;
    name = (rest ? String.fromCharCode(64 + rest) : "Z") + name;
    n = Math.floor(n / 26);
  }
  return name;
}
`,
    },
    {
      name: 'Goes one back only once, at the beginning',
      js: `
function columnName(n) {
  let name = "";
  n--;
  do { name = String.fromCharCode(65 + (n % 26)) + name; n = Math.floor(n / 26); } while (n > 0);
  return name;
}
`,
    },
    {
      name: 'Puts the letters down in the wrong order',
      js: `
function columnName(n) {
  let name = "";
  while (n > 0) { n--; name += String.fromCharCode(65 + (n % 26)); n = Math.floor(n / 26); }
  return name;
}
`,
    },
    {
      name: 'Can only make names with one or two letters',
      js: `
function columnName(n) {
  n--;
  const last = String.fromCharCode(65 + (n % 26)), front = Math.floor(n / 26);
  return front ? String.fromCharCode(64 + front) + last : last;
}
`,
    },
  ],
  mistakes: [
    { title: 'Trouble at Z', text: '52 divided by 26 is 2 and leaves 0. If you write Z for the 0 and go on with the 2, you get BZ. The Z has used up a full row of 26, so only 1 is left for the front. Going one back before the division takes care of that.', wrong: 'Writes Z for the remainder 0, but leaves the front as it is', shows: { n: 52 } },
    { title: 'Going one back only once', text: 'If the 1 is subtracted only before the loop, A is a zero for all other places. Then 27 becomes BA, and the names from AA to AZ never occur. Each round needs its own step back.', wrong: 'Goes one back only once, at the beginning', shows: { n: 27 } },
    { title: 'The letters in the wrong order', text: 'The remainders give the last letter first. Each new letter belongs in front of those that are there, or the name has to be turned around at the end. AA hides this mistake, AZ shows it.', wrong: 'Puts the letters down in the wrong order', shows: { n: 52 } },
    { title: 'Stopping at two letters', text: 'Two letters are enough up to 702. The next column has three, so use a loop and not one line for the front and one for the back.', wrong: 'Can only make names with one or two letters', shows: { n: 703 } },
  ],
  questions: [
    { q: 'How do I get the number back from a name?', a: 'Read the name from the left. Multiply what you have by 26 and add the next letter, with A as 1 and Z as 26. AZ is 1 · 26 + 26 = 52. Here no trap is waiting, because nothing has to be divided.' },
    { q: 'Why is this not normal counting with 26 digits?', a: 'With normal digits 1, 01 and 001 are the same number, so a 0 in front adds nothing. Here A, AA and AAA are three different columns. That is only possible because A stands for 1 and there is no sign for 0.' },
    { q: 'Could we count without a zero with our digits too?', a: 'Yes. Take the digits 1 to 9 and one more for ten, say X. Then after 9 comes X, and after X comes 11. The number twenty would be 1X: one ten and ten more. Every number has exactly one such name.' },
    { q: 'How many columns can a table have?', a: 'Widespread table programs end at 16,384 columns. The last one is called XFD. With three letters there would be room for 18,278, up to ZZZ.' },
  ],
  related: ['write-a-number-in-another-base', 'roman-numeral-to-number', 'sum-of-digits-until-one-is-left'],
}
