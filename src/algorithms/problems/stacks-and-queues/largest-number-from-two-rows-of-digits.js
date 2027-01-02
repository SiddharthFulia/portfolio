const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const many = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`
const and = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const digits = (r, n, some = '0123456789') => r.list(n, () => r.pick([...some])).join('')
const MOST = 500

// Both rows as one table, and a number laid out below it
const belts = (first, second, tone = {}) => ({ rows: [0, 1].map((row) => range(0, Math.max(first.length, second.length, 1)).map((i) => [first, second][row][i] ?? '')), left: ['first', 'second'], tone })
const laid = (k, text, tone) => ({ cells: range(0, k).map((i) => text[i] ?? null), tone: tone ? { [tone]: range(0, k) } : {} })

// The best `size` digits of one row: their places, and who was pushed off by whom
function pick(row, size) {
  const stack = [], pushed = []
  let spare = row.length - size
  for (let i = 0; i < row.length; i++) {
    while (spare && stack.length && row[stack.at(-1)] < row[i]) { pushed.push([stack.pop(), i]); spare-- }
    stack.push(i)
  }
  return { places: stack.slice(0, size), pushed, rest: stack.slice(size) }
}

export default {
  rank: 10021,
  title: 'Largest number from two rows of digits',
  also: ['largest number from two arrays', 'choose k digits from two rows', 'merge two digit sequences to the maximum', 'lexicographically largest merge'],
  level: 'hard',
  sections: ['greedy', 'two-pointers'],
  parts: { 'stacks-and-queues': 'monotonic-stack' },
  tags: ['monotonic stack', 'greedy', 'two pointers'],
  topics: ['stacks'],
  about: 'Two belts bring tiles with digits, and you lay k of them in a row. Which ones do you let go by, so that the number gets as large as possible?',

  task: [
    'Two belts run towards you, each with tiles in a fixed order, and on every tile is one digit. `first` and `second` are the digits of the two belts as texts, the tile that comes first at the front. One belt may be empty.',
    'Again and again you turn to one of the belts and do one of two things with its front tile: you lay it down to the right of those that lie there already, or you let it fall, and then it is lost. Between the belts you change as you like.',
    'In the end exactly `k` tiles must lie there. Read as one number, they should be as **large** as possible. Return this number as a text with `k` digits, also when zeros stand at its front.',
  ],
  call: {
    name: 'largestNumber',
    takes: {
      first: { type: 'string', label: 'First belt', least: 0, upTo: MOST, most: 4, letters: '0-9', lettersSay: 'only digits from 0 to 9' },
      second: { type: 'string', label: 'Second belt', least: 0, upTo: MOST, most: 4, letters: '0-9', lettersSay: 'only digits from 0 to 9' },
      k: { type: 'int', label: 'Tiles to lay down', min: 1, max: 2 * MOST, most: 8 },
    },
    gives: 'string',
    valid: ({ first, second, k }) => (k > first.length + second.length ? `There ${first.length + second.length === 1 ? 'is only 1 tile' : `are only ${first.length + second.length} tiles`} on both belts, so k can't be ${k}.` : undefined),
  },
  examples: [
    { in: { first: '5284', second: '5446', k: 5 }, out: '85464', why: '5 and 2 fall from the first belt, and 8 is laid down. Then come 5, 4 and 6 from the second belt, where one 4 falls, and at the end the 4 of the first one.' },
    { in: { first: '90', second: '909', k: 5 }, out: '99090', why: 'All five tiles are needed, so only the order is open. The second 0 that is laid down has to wait until the last 9 is out.' },
    { in: { first: '00', second: '0', k: 2 }, out: '00', why: 'Two tiles make two digits, even if both are 0.' },
  ],
  limits: [
    { is: '0 to 500 digits on each belt', so: 'The number of choices has hundreds of digits. But for each belt there are only 501 places where you can stand.' },
    { is: 'k from 1 to 1,000, and no more than there are tiles', so: 'One belt alone may not have enough. And a number with 1,000 digits fits into no type, so compare the texts.', met: ({ first, second, k }) => k === 1000 && k === first.length + second.length },
  ],
  hints: [
    'Two numbers of the same length: which digit decides first? So what do you want to lay down as the very first tile, and when is that not allowed?',
    'Suppose somebody tells you how many tiles come from the first belt. Then there are three smaller tasks. Which ones?',
    'While laying the two choices together you meet the same digit on both belts. From which one do you take it? Look further than one tile ahead.',
  ],
  asks: {
    views: { belts: { type: 'grid', label: 'the belts, their front is on the left' }, number: { type: 'row', label: 'laid down', index: false } },
    *steps({ first, second, k }) {
      const draw = (say, text, tone = {}, look) => ({ say, belts: belts(first, second, tone), number: laid(k, text, look) })
      yield draw('Two belts with four tiles each. Five of the eight should make the largest number.', '')
      yield draw('You can begin with the 8. Then 5 and 2 in front of it have to fall, and they are lost.', '8', { gone: [[0, 0], [0, 1]], now: [[0, 2]] })
      yield draw('Change to the other belt whenever you like: lay down 5 and 4, and let the other 4 fall.', '854', { gone: [[0, 0], [0, 1], [1, 2]], kept: [[0, 2]], now: [[1, 0], [1, 1]] })
      yield draw('Then the 6, and at last the 4 of the first belt. Five tiles lie there: 85464.', '85464', { gone: [[0, 0], [0, 1], [1, 2]], kept: [[0, 2], [1, 0], [1, 1]], now: [[1, 3], [0, 3]] })
      yield draw('8 and the whole second belt would be 85446. That is less, the fourth digit decides.', '85446', { gone: [[0, 0], [0, 1], [0, 3]], kept: [[0, 2], [1, 0], [1, 1], [1, 2], [1, 3]] }, 'bad')
      yield draw('No choice gives more than 85464. Return it as a text.', '85464', { gone: [[0, 0], [0, 1], [1, 2]], good: [[0, 2], [0, 3], [1, 0], [1, 1], [1, 3]] }, 'good')
    },
  },
  hidden: [
    { name: 'One tile and an empty belt', in: { first: '', second: '5', k: 1 }, breaks: 'Looking at the front tile of a belt that has none.' },
    { name: 'A belt with too few tiles', in: { first: '9', second: '12', k: 3 }, breaks: 'Asking a belt for more digits than it has. The first belt can give one tile only, and a shorter text like 92 looks larger than 912.', catches: ['Asks a belt for more than it has'] },
    { name: 'The second belt is empty', in: { first: '3091', second: '', k: 3 }, breaks: 'Pushing off every smaller digit that can be pushed off. Only one may go, and then the 0 is the one: 391.', catches: ['Asks a belt for more than it has'] },
    { name: 'Equal until one belt ends', in: { first: '83', second: '838', k: 5 }, breaks: 'Comparing only the next tiles. Both belts begin with 83, and only after that one of them has an 8 to offer.', catches: ['Compares only the next tile', 'Keeps one of several equal places'] },
    { name: 'Chosen after joining', in: { first: '19', second: '5', k: 2 }, breaks: 'Joining the belts to the largest number first and leaving digits out later. That gives 519 and then 59, but 95 is possible.', catches: ['Joins the belts first and picks later'] },
    { name: 'Belts that take turns', in: { first: '86', second: '75', k: 4 }, breaks: 'Emptying one belt and then the other. The best order changes the belt after every tile.', catches: ['Empties one belt after the other'] },
    { name: 'Zeros at the front', in: { first: '0', second: '00', k: 3 }, breaks: 'Turning the text into a number on the way. Then only one 0 is left of the three.', catches: ['Loses the zeros at the front'] },
    { name: 'The same digit twice', in: { first: '4185', second: '482', k: 5 }, breaks: 'Going on with one of the places where a digit is found and forgetting the other one. Only one of them leads to the best end.', catches: ['Joins the belts first and picks later', 'Keeps one of several equal places'] },
    { name: 'Too long for a number type', size: 30, make: (r, n) => ({ first: digits(r, n, '12'), second: digits(r, n, '12'), k: n }), breaks: 'Turning two results into numbers to compare them. With 30 digits they are rounded, and a later and larger one looks the same.', catches: ['Compares as numbers'] },
    { name: 'Largest size, by chance', size: MOST, make: 'random', breaks: 'Trying the choices one by one, and keeping a text for each pair of places.', catches: ['text-for-each-pair', 'Compares as numbers', 'Joins the belts first and picks later'] },
    { name: 'Largest size, all tiles', size: MOST, make: (r, n) => ({ first: digits(r, n, '12'), second: digits(r, n, '12'), k: 2 * n }), breaks: 'Comparing one tile ahead. No tile may fall, and with two digits only the same one lies at the front of both belts again and again.', catches: ['text-for-each-pair', 'Compares only the next tile', 'Keeps one of several equal places', 'Empties one belt after the other'] },
    { name: 'Largest size, only zeros', size: MOST, make: 'worst', want: ({ k }) => '0'.repeat(k), breaks: 'A comparison that always runs to the end, and numbers instead of texts.', catches: ['text-for-each-pair', 'Loses the zeros at the front'] },
    { name: 'Largest size, different at the very end', size: MOST, make: (r, n) => ({ first: '7'.repeat(n - 1) + '5', second: '7'.repeat(n - 1) + '9', k: n + (n >> 1) }), breaks: 'Comparing a few tiles and then giving up. The two belts are alike in all tiles but the last.', catches: ['text-for-each-pair'] },
  ],
  random(r, n = r.int(1, 4)) {
    if (n > 4) return { first: digits(r, n), second: digits(r, n), k: n }
    const some = r.pick(['0123456789', '123', '12', '5678', '019']), a = r.int(0, n), b = r.int(a ? 0 : 1, 4)
    return { first: digits(r, a, some), second: digits(r, b, some), k: r.int(1, a + b) }
  },
  worst: (n) => ({ first: '0'.repeat(n), second: '0'.repeat(n), k: 2 * n }),

  approaches: [
    {
      id: 'text-for-each-pair',
      name: 'The best text for every pair of places',
      time: 'O(n · m · k²)', space: 'O(n · m · k)', growth: false,
      cost: 'For two belts of 500 tiles there are 251,001 pairs of places, for each of up to 1,000 lengths, and every text is copied and compared. That is more than 100 billion letters.',
      idea: [
        'Ask for less: what is the largest number of `c` digits if only the first `i` tiles of one belt and the first `j` tiles of the other are there?',
        'The last of these tiles either falls or is laid down. If it falls, the answer is the one for a tile less. If it is laid down, it stands behind the best number of `c - 1` digits from the tiles before it. So there are four candidates, and the largest wins. Go through the lengths from 1 to `k`, with one table for each.',
      ],
      right: 'The last tile that is laid down comes from one of the two belts, and everything before it was made of tiles further in front. Of two texts of the same length the larger stays the larger when the same digit is put behind both. So it is enough to keep the best one for each pair.',
      use: 'For short belts, and as a check for the quick ways. It needs no clever thought about equal digits.',
      views: { table: { type: 'grid', label: 'best text: first belt down, second across' } },
      *steps({ first, second, k }) {
        const n = first.length, m = second.length, left = ['none', ...range(1, n + 1).map((i) => first.slice(0, i))], top = ['none', ...range(1, m + 1).map((j) => second.slice(0, j))]
        let old = range(0, n + 1).map(() => Array(m + 1).fill(''))
        const draw = (at, say, table, tone = {}, vars = {}) => ({ at, say, vars, table: { rows: table.map((row) => [...row]), left, top, tone } })
        yield draw('begin', 'With no digit every text is empty. Each row has one tile more of the first belt, each column one more of the second.', old)
        for (let c = 1; c <= k; c++) {
          const now = range(0, n + 1).map(() => Array(m + 1).fill('')), fresh = []
          for (let i = 0; i <= n; i++) {
            for (let j = 0; j <= m; j++) {
              if (i + j < c) continue
              const from = []
              if (i) from.push(now[i - 1][j], old[i - 1][j] + first[i - 1])
              if (j) from.push(now[i][j - 1], old[i][j - 1] + second[j - 1])
              now[i][j] = from.reduce((a, b) => (b > a ? b : a))
              fresh.push([i, j])
            }
          }
          const corner = now[n][m]
          yield draw(['length', ...(n ? ['first'] : []), ...(m ? ['second'] : [])], c === 1 ? `One digit: each place has the largest digit so far. With all tiles that is ${corner}.` : `${c} digits: a tile falls, or it goes behind a text of ${many(c - 1, 'digit')}. With all tiles the best is ${corner}.`, now, { gone: range(0, n + 1).flatMap((i) => range(0, m + 1).filter((j) => i + j < c).map((j) => [i, j])), now: [[n, m]] }, { length: c })
          old = now
        }
        yield draw('end', `With all tiles of both belts and ${many(k, 'digit')} it is ${old[n][m]}.`, old, { good: [[n, m]] })
        return old[n][m]
      },
      code: {
        python: `
def largest_number(first, second, k):
    n, m = len(first), len(second)
    old = [[""] * (m + 1) for _ in range(n + 1)]        #@ begin
    for length in range(1, k + 1):                      #@ length
        now = [[""] * (m + 1) for _ in range(n + 1)]    #@ length
        for i in range(n + 1):
            for j in range(m + 1):
                if i + j < length:
                    continue
                best = ""
                if i:
                    best = max(now[i - 1][j], old[i - 1][j] + first[i - 1])   #@ first
                if j:
                    best = max(best, now[i][j - 1], old[i][j - 1] + second[j - 1])   #@ second
                now[i][j] = best
        old = now
    return old[n][m]                                    #@ end
`,
        js: `
function largestNumber(first, second, k) {
  const n = first.length, m = second.length;
  const table = () => Array.from({ length: n + 1 }, () => Array(m + 1).fill(""));
  const larger = (a, b) => (a > b ? a : b);
  let old = table();                                    //@ begin
  for (let length = 1; length <= k; length++) {         //@ length
    const now = table();                                //@ length
    for (let i = 0; i <= n; i++) {
      for (let j = 0; j <= m; j++) {
        if (i + j < length) continue;
        let best = "";
        if (i) best = larger(now[i - 1][j], old[i - 1][j] + first[i - 1]);   //@ first
        if (j) {
          best = larger(best, now[i][j - 1]);           //@ second
          best = larger(best, old[i][j - 1] + second[j - 1]);   //@ second
        }
        now[i][j] = best;
      }
    }
    old = now;
  }
  return old[n][m];                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static String largestNumber(String first, String second, int k) {
    int n = first.length(), m = second.length();
    String[][] old = table(n, m);                       //@ begin
    for (int length = 1; length <= k; length++) {       //@ length
      String[][] now = table(n, m);                     //@ length
      for (int i = 0; i <= n; i++) {
        for (int j = 0; j <= m; j++) {
          if (i + j < length) continue;
          String best = "";
          if (i > 0) best = larger(now[i - 1][j], old[i - 1][j] + first.charAt(i - 1));   //@ first
          if (j > 0) {
            best = larger(best, now[i][j - 1]);         //@ second
            best = larger(best, old[i][j - 1] + second.charAt(j - 1));   //@ second
          }
          now[i][j] = best;
        }
      }
      old = now;
    }
    return old[n][m];                                   //@ end
  }

  static String[][] table(int n, int m) {
    String[][] rows = new String[n + 1][m + 1];
    for (String[] row : rows) Arrays.fill(row, "");
    return rows;
  }

  static String larger(String a, String b) {
    return a.compareTo(b) > 0 ? a : b;
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

string largestNumber(const string& first, const string& second, int k) {
  int n = first.size(), m = second.size();
  vector<vector<string>> old(n + 1, vector<string>(m + 1));   //@ begin
  for (int length = 1; length <= k; length++) {         //@ length
    vector<vector<string>> now(n + 1, vector<string>(m + 1));   //@ length
    for (int i = 0; i <= n; i++) {
      for (int j = 0; j <= m; j++) {
        if (i + j < length) continue;
        string best;
        if (i) best = max(now[i - 1][j], old[i - 1][j] + first[i - 1]);   //@ first
        if (j) {
          best = max(best, now[i][j - 1]);              //@ second
          best = max(best, old[i][j - 1] + second[j - 1]);   //@ second
        }
        now[i][j] = best;
      }
    }
    old = now;
  }
  return old[n][m];                                     //@ end
}
`,
      },
    },
    {
      id: 'split-pick-join',
      name: 'Try each split, pick, then join',
      time: 'O(n · (n + m + k²))', space: 'O(n + m)', growth: false,
      cost: 'There are up to 501 splits. For each one both belts are read once, and joining makes k comparisons. Most of these end after a few digits, in the worst case each runs over k / 2.',
      idea: [
        'Say how many tiles come from the first belt. Then the rest comes from the second, and there are three small tasks: the best choice from each belt, and the best way to join the two.',
        'For one belt take a stack. A new digit pushes off the smaller ones right before it, as long as enough tiles remain. What is too much at the end is cut off.',
        'For joining always take the larger front digit. If both are equal, compare **everything that is left** of the two choices and take from the larger one. Behind it the better digits come sooner.',
      ],
      right: 'Each result takes some number of tiles from the first belt, so it belongs to one of the splits. In one split a better choice from a belt never makes the joined number worse, because you could join it in the same pattern. A digit on the stack that has a larger one right behind it is better left out, if that is allowed, since the place further left decides. And in joining, whoever takes an equal digit from the smaller rest sees the larger digit behind it later or not at all.',
      use: 'When the two steps are wanted for themselves too: the best choice from one row, or the largest way to join two rows. Both come up in other tasks.',
      views: { belts: { type: 'grid', label: 'the belts' }, stack: { type: 'stack', label: 'the stack for one belt' }, number: { type: 'row', label: 'joined', index: false } },
      *steps({ first, second, k }) {
        let best = ''
        const draw = (at, say, tone = {}, stack = [], text = '', look) => ({ at, say, vars: { best }, belts: belts(first, second, tone), stack: { cells: stack }, number: laid(k, text, look) })
        const from = Math.max(0, k - second.length), to = Math.min(k, first.length)
        yield draw('begin', `${many(k, 'tile')} are needed. The first belt can give ${from === to ? `exactly ${from}` : `${from} to ${to}`} of them, the second one the rest.`)
        const told = (row, name, size) => {
          const { pushed, rest } = pick(row, size), spare = row.length - size, by = [...new Set(pushed.map(([, i]) => i))]
          if (!size) return `Nothing comes from the ${name} belt.`
          if (!spare) return `All ${size} from the ${name} belt.`
          const parts = by.map((i) => `${row[i]} pushes ${and(pushed.filter(([, j]) => j === i).map(([j]) => row[j]))} off`)
          if (rest.length) parts.push(`${and(rest.map((i) => row[i]))} at the end ${rest.length === 1 ? 'is' : 'are'} too much`)
          return `${size} from the ${name} belt, so ${spare} must go: ${parts.join(', and ')}.`
        }
        for (let x = from; x <= to; x++) {
          const one = pick(first, x), two = pick(second, k - x), a = one.places.map((i) => first[i]).join(''), b = two.places.map((i) => second[i]).join('')
          const tone = (row, { places }, text) => ({ kept: places.map((i) => [row, i]), gone: range(0, text.length).filter((i) => !places.includes(i)).map((i) => [row, i]) })
          const up = tone(0, one, first), down = tone(1, two, second)
          yield draw(['split', 'pick'], told(first, 'first', x), up, [...a])
          yield draw(['split', 'pick'], told(second, 'second', k - x), { kept: [...up.kept, ...down.kept], gone: [...up.gone, ...down.gone] }, [...b])
          let text = '', i = 0, j = 0, tie = ''
          while (i < a.length || j < b.length) {
            if (a[i] === b[j] && a.slice(i) !== b.slice(j) && !tie) tie = `${a.slice(i)} or ${b.slice(j)}`
            if (a.slice(i) >= b.slice(j)) text += a[i++]; else text += b[j++]
          }
          const better = text > best
          const say = `Join ${a || 'nothing'} and ${b || 'nothing'}${tie ? `, with a look at all that is left (${tie})` : ''}: ${text}. ${better ? best ? `More than ${best}.` : 'The first number.' : `Not more than ${best}.`}`
          if (better) best = text
          yield draw(['join', 'best'], say, { now: [...up.kept, ...down.kept], gone: [...up.gone, ...down.gone] }, [], text, better ? 'good' : 'bad')
        }
        yield draw('end', `All splits are tried. Return ${best}.`, {}, [], best, 'good')
        return best
      },
      code: {
        python: `
def largest_of_one(row, size):
    spare, stack = len(row) - size, []
    for digit in row:                                   #@ pick
        while spare and stack and stack[-1] < digit:    #@ pick
            stack.pop()                                 #@ pick
            spare -= 1                                  #@ pick
        stack.append(digit)                             #@ pick
    return "".join(stack[:size])                        #@ pick

def joined(a, b):
    text, i, j = [], 0, 0
    while i < len(a) or j < len(b):                     #@ join
        if a[i:] >= b[j:]:                              #@ join
            text.append(a[i])                           #@ join
            i += 1                                      #@ join
        else:
            text.append(b[j])                           #@ join
            j += 1                                      #@ join
    return "".join(text)

def largest_number(first, second, k):
    best = ""                                           #@ begin
    fewest, most = max(0, k - len(second)), min(k, len(first))   #@ begin
    for size in range(fewest, most + 1):                #@ split
        a = largest_of_one(first, size)                 #@ split
        b = largest_of_one(second, k - size)            #@ split
        best = max(best, joined(a, b))                  #@ best
    return best                                         #@ end
`,
        js: `
function largestOfOne(row, size) {
  const stack = [];
  let spare = row.length - size;
  for (const digit of row) {                            //@ pick
    while (spare && stack.length && stack.at(-1) < digit) {   //@ pick
      stack.pop();                                      //@ pick
      spare--;                                          //@ pick
    }
    stack.push(digit);                                  //@ pick
  }
  return stack.slice(0, size).join("");                 //@ pick
}

function joined(a, b) {
  let text = "", i = 0, j = 0;
  while (i < a.length || j < b.length) {                //@ join
    if (a.slice(i) >= b.slice(j)) text += a[i++];       //@ join
    else text += b[j++];                                //@ join
  }
  return text;
}

function largestNumber(first, second, k) {
  let best = "";                                        //@ begin
  const fewest = Math.max(0, k - second.length), most = Math.min(k, first.length);   //@ begin
  for (let size = fewest; size <= most; size++) {       //@ split
    const a = largestOfOne(first, size);                //@ split
    const b = largestOfOne(second, k - size);           //@ split
    const text = joined(a, b);
    if (text > best) best = text;                       //@ best
  }
  return best;                                          //@ end
}
`,
        java: `
class Solution {
  static String largestOfOne(String row, int size) {
    StringBuilder stack = new StringBuilder();
    int spare = row.length() - size;
    for (char digit : row.toCharArray()) {              //@ pick
      while (spare > 0 && stack.length() > 0 && stack.charAt(stack.length() - 1) < digit) {   //@ pick
        stack.setLength(stack.length() - 1);            //@ pick
        spare--;                                        //@ pick
      }
      stack.append(digit);                              //@ pick
    }
    return stack.substring(0, size);                    //@ pick
  }

  static String joined(String a, String b) {
    StringBuilder text = new StringBuilder();
    int i = 0, j = 0;
    while (i < a.length() || j < b.length()) {          //@ join
      if (a.substring(i).compareTo(b.substring(j)) >= 0) text.append(a.charAt(i++));   //@ join
      else text.append(b.charAt(j++));                  //@ join
    }
    return text.toString();
  }

  static String largestNumber(String first, String second, int k) {
    String best = "";                                   //@ begin
    int fewest = Math.max(0, k - second.length()), most = Math.min(k, first.length());   //@ begin
    for (int size = fewest; size <= most; size++) {     //@ split
      String a = largestOfOne(first, size);             //@ split
      String b = largestOfOne(second, k - size);        //@ split
      String text = joined(a, b);
      if (text.compareTo(best) > 0) best = text;        //@ best
    }
    return best;                                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
using namespace std;

string largestOfOne(const string& row, int size) {
  string stack;
  int spare = (int)row.size() - size;
  for (char digit : row) {                              //@ pick
    while (spare > 0 && !stack.empty() && stack.back() < digit) {   //@ pick
      stack.pop_back();                                 //@ pick
      spare--;                                          //@ pick
    }
    stack.push_back(digit);                             //@ pick
  }
  return stack.substr(0, size);                         //@ pick
}

string joined(const string& a, const string& b) {
  string text;
  size_t i = 0, j = 0;
  while (i < a.size() || j < b.size()) {                //@ join
    if (a.compare(i, string::npos, b, j, string::npos) >= 0) text += a[i++];   //@ join
    else text += b[j++];                                //@ join
  }
  return text;
}

string largestNumber(const string& first, const string& second, int k) {
  string best;                                          //@ begin
  int fewest = max(0, k - (int)second.size()), most = min(k, (int)first.size());   //@ begin
  for (int size = fewest; size <= most; size++) {       //@ split
    string a = largestOfOne(first, size);               //@ split
    string b = largestOfOne(second, k - size);          //@ split
    best = max(best, joined(a, b));                     //@ best
  }
  return best;                                          //@ end
}
`,
      },
    },
    {
      id: 'digit-by-digit',
      name: 'Digit by digit, from all places at once',
      time: 'O(k · n)', space: 'O(n + m)', growth: false,
      cost: 'For each of the k digits up to ten digits are tried from up to n + 1 places. With 1,000 digits and 500 tiles on a belt that is about 5 million looks, in the worst case.',
      idea: [
        'The first digit decides most, so make it as large as possible, then the second, and so on. A digit is allowed if enough tiles are left behind it for the rest of the number.',
        'The same digit may be found on both belts, and you can\'t know yet which one is better. So don\'t decide. Keep **every** place where you can stand after this digit: so many tiles used of the first belt, so many of the second.',
        'For the next digit look from all these places. The largest digit that one of them can reach is the right one, and the places that don\'t reach it are dropped. Among places with equally many tiles used of the first belt only the one counts that has used the fewest of the second. So there are never more than n + 1.',
      ],
      right: 'All places that are kept stand for the same digits so far, and these digits are the best possible. The next digit is the largest that any of them allows, so the number stays the best with one digit more. No chance is lost: after a digit it is always better to have taken its nearest tile, because every tile that is left then would also be left later.',
      use: 'When belts have long equal pieces, because here nothing is compared. And as a habit: if two choices look the same now, carry both along.',
      views: { places: { type: 'grid', label: 'where you can stand, and the tiles left' }, number: { type: 'row', label: 'laid down', index: false } },
      *steps({ first, second, k }) {
        const n = first.length, m = second.length
        let reach = [[0, 0]], number = ''
        const draw = (at, say, tone, look) => ({ at, say, vars: {}, places: { rows: range(0, n + 1).map((i) => range(0, m + 1).map((j) => n + m - i - j)), left: ['', ...first], top: ['', ...second], tone }, number: laid(k, number, look) })
        yield draw('begin', `You stand at the top left: nothing used, ${n + m} tiles left. Down uses tiles of the first belt, right those of the second.`, { now: reach })
        for (let need = k - 1; need >= 0; need--) {
          for (let digit = 9; digit >= 0; digit--) {
            const after = new Map()
            for (const [i, j] of reach) {
              const p = first.indexOf(digit, i), q = second.indexOf(digit, j)
              if (p >= 0 && n - p - 1 + m - j >= need) after.set(p + 1, Math.min(after.get(p + 1) ?? m, j))
              if (q >= 0 && n - i + m - q - 1 >= need) after.set(i, Math.min(after.get(i) ?? m, q + 1))
            }
            if (!after.size) continue
            const before = reach
            reach = [...after].sort((a, b) => a[0] - b[0])
            number += digit
            const larger = Math.max(-1, ...before.flatMap(([i, j]) => [...first.slice(i), ...second.slice(j)].map(Number)))
            yield draw(['try', 'keep'], `${digit} is the largest digit with ${need ? `at least ${many(need, 'tile')} left behind it` : 'nothing more needed'}.${larger > digit ? ` Behind ${larger} there are too few.` : ''} ${reach.length === 1 ? 'One place is left to stand.' : `${reach.length} places lead to it, so keep them all.`}`, { pair: before.filter(([i, j]) => !reach.some(([a, b]) => a === i && b === j)), now: reach })
            break
          }
        }
        yield draw('end', `${many(k, 'digit')} lie there. Return ${number}.`, { kept: reach }, 'good')
        return number
      },
      code: {
        python: `
def next_places(row):
    n = len(row)
    table = [[n] * 10 for _ in range(n + 1)]
    for i in range(n - 1, -1, -1):
        table[i] = table[i + 1][:]
        table[i][int(row[i])] = i
    return table

def largest_number(first, second, k):
    n, m, number = len(first), len(second), []
    one, two = next_places(first), next_places(second)
    reach = {0: 0}                                      #@ begin
    for need in range(k - 1, -1, -1):
        for digit in range(9, -1, -1):
            after = {}
            for i, j in reach.items():                  #@ try
                p, q = one[i][digit], two[j][digit]     #@ try
                if p < n and n - p - 1 + m - j >= need:   #@ try
                    after[p + 1] = min(after.get(p + 1, m), j)   #@ try
                if q < m and n - i + m - q - 1 >= need:   #@ try
                    after[i] = min(after.get(i, m), q + 1)   #@ try
            if after:
                break
        number.append(str(digit))                       #@ keep
        reach = after                                   #@ keep
    return "".join(number)                              #@ end
`,
        js: `
function nextPlaces(row) {
  const table = [Array(10).fill(row.length)];
  for (let i = row.length - 1; i >= 0; i--) {
    table.push([...table.at(-1)]);
    table.at(-1)[row[i]] = i;
  }
  return table.reverse();
}

function largestNumber(first, second, k) {
  const n = first.length, m = second.length, none = m + 1;
  const one = nextPlaces(first), two = nextPlaces(second);
  let reach = Array(n + 1).fill(none), number = "";     //@ begin
  reach[0] = 0;                                         //@ begin
  for (let need = k - 1; need >= 0; need--) {
    let digit = 9;
    for (; ; digit--) {
      const after = Array(n + 1).fill(none);
      let found = false;
      for (let i = 0; i <= n; i++) {                    //@ try
        const j = reach[i];                             //@ try
        if (j === none) continue;
        const p = one[i][digit], q = two[j][digit];     //@ try
        if (p < n && n - p - 1 + m - j >= need) {       //@ try
          after[p + 1] = Math.min(after[p + 1], j);     //@ try
          found = true;
        }
        if (q < m && n - i + m - q - 1 >= need) {       //@ try
          after[i] = Math.min(after[i], q + 1);         //@ try
          found = true;
        }
      }
      if (found) {
        reach = after;                                  //@ keep
        break;
      }
    }
    number += digit;                                    //@ keep
  }
  return number;                                        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] nextPlaces(String row) {
    int n = row.length();
    int[][] table = new int[n + 1][10];
    Arrays.fill(table[n], n);
    for (int i = n - 1; i >= 0; i--) {
      table[i] = table[i + 1].clone();
      table[i][row.charAt(i) - '0'] = i;
    }
    return table;
  }

  static String largestNumber(String first, String second, int k) {
    int n = first.length(), m = second.length(), none = m + 1;
    int[][] one = nextPlaces(first), two = nextPlaces(second);
    StringBuilder number = new StringBuilder();         //@ begin
    int[] reach = new int[n + 1];                       //@ begin
    Arrays.fill(reach, none);                           //@ begin
    reach[0] = 0;                                       //@ begin
    for (int need = k - 1; need >= 0; need--) {
      int digit = 9;
      for (; ; digit--) {
        int[] after = new int[n + 1];
        Arrays.fill(after, none);
        boolean found = false;
        for (int i = 0; i <= n; i++) {                  //@ try
          int j = reach[i];                             //@ try
          if (j == none) continue;
          int p = one[i][digit], q = two[j][digit];     //@ try
          if (p < n && n - p - 1 + m - j >= need) {     //@ try
            after[p + 1] = Math.min(after[p + 1], j);   //@ try
            found = true;
          }
          if (q < m && n - i + m - q - 1 >= need) {     //@ try
            after[i] = Math.min(after[i], q + 1);       //@ try
            found = true;
          }
        }
        if (found) {
          reach = after;                                //@ keep
          break;
        }
      }
      number.append(digit);                             //@ keep
    }
    return number.toString();                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

vector<vector<int>> nextPlaces(const string& row) {
  int n = row.size();
  vector<vector<int>> table(n + 1, vector<int>(10, n));
  for (int i = n - 1; i >= 0; i--) {
    table[i] = table[i + 1];
    table[i][row[i] - '0'] = i;
  }
  return table;
}

string largestNumber(const string& first, const string& second, int k) {
  int n = first.size(), m = second.size(), none = m + 1;
  vector<vector<int>> one = nextPlaces(first), two = nextPlaces(second);
  string number;                                        //@ begin
  vector<int> reach(n + 1, none);                       //@ begin
  reach[0] = 0;                                         //@ begin
  for (int need = k - 1; need >= 0; need--) {
    int digit = 9;
    for (; ; digit--) {
      vector<int> after(n + 1, none);
      bool found = false;
      for (int i = 0; i <= n; i++) {                    //@ try
        int j = reach[i];                               //@ try
        if (j == none) continue;
        int p = one[i][digit], q = two[j][digit];       //@ try
        if (p < n && n - p - 1 + m - j >= need) {       //@ try
          after[p + 1] = min(after[p + 1], j);          //@ try
          found = true;
        }
        if (q < m && n - i + m - q - 1 >= need) {       //@ try
          after[i] = min(after[i], q + 1);              //@ try
          found = true;
        }
      }
      if (found) {
        reach = after;                                  //@ keep
        break;
      }
    }
    number += char('0' + digit);                        //@ keep
  }
  return number;                                        //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Compares only the next tile', js: variant({ front: '(a[i] ?? "") >= (b[j] ?? "")' }) },
    { name: 'Asks a belt for more than it has', js: variant({ fewest: '0', most: 'k' }) },
    { name: 'Compares as numbers', js: variant({ more: 'best === "" || Number(text) > Number(best)' }) },
    { name: 'Empties one belt after the other', js: variant({ join: '(a, b) => (a + b > b + a ? a + b : b + a)' }) },
    { name: 'Loses the zeros at the front', js: variant({ end: 'best.replace(/^0+(?=.)/, "")' }) },
    { name: 'Joins the belts first and picks later', js: variant({ loop: 'best = pick(join(first, second), k);' }) },
    { name: 'Keeps one of several equal places', js: `
function largestNumber(first, second, k) {
  let i = 0, j = 0, text = "";
  for (let need = k - 1; need >= 0; need--) {
    for (let digit = 9; digit >= 0; digit--) {
      const p = first.indexOf(digit, i), q = second.indexOf(digit, j);
      const up = p >= 0 && first.length - p - 1 + second.length - j >= need;
      const down = q >= 0 && first.length - i + second.length - q - 1 >= need;
      if (!up && !down) continue;
      if (up && (!down || p - i <= q - j)) i = p + 1;
      else j = q + 1;
      text += digit;
      break;
    }
  }
  return text;
}
` },
  ],
  mistakes: [
    { title: 'Looking only one tile ahead', text: 'When both belts show the same digit, the next ones decide from where you take it. Compare the whole rest of both. If one rest is the beginning of the other, the longer one goes first.', wrong: 'Compares only the next tile', shows: { first: '61', second: '616', k: 5 } },
    { title: 'Taking more than a belt has', text: 'The first belt gives at most its own length, and at least what the second can\'t give. Outside of these borders the number gets too short, and as a text a short one can look larger than a long one.', wrong: 'Asks a belt for more than it has', shows: { first: '8', second: '35', k: 3 } },
    { title: 'Joining before choosing', text: 'If you join all tiles first, good digits end up behind small ones from the other belt that never had to come before them. Choose from each belt alone, then join.', wrong: 'Joins the belts first and picks later', shows: { first: '27', second: '4', k: 2 } },
    { title: 'Comparing numbers of 500 digits', text: 'From about 16 digits on a number in JavaScript or a `double` is rounded, and two different results look the same. Texts of the same length compare exactly like numbers, so leave them as texts.' },
  ],
  questions: [
    { q: 'Why does the larger rest go first when the front digits are equal?', a: 'Both rests begin with the same piece. Where they differ, one has the larger digit. If you take from that one, you reach this digit sooner, and it can be laid down before the smaller digit of the other belt.' },
    { q: 'Why not choose the best k digits of each belt and join them?', a: 'Because the result would have too many digits, and it is not clear which ones to leave out again. The number of tiles from each belt has to be fixed first. There are only 501 possible splits, so try them all.' },
    { q: 'Can the best split be found without trying?', a: 'Not with a simple rule. One tile more from a belt changes its whole choice, and the results can go up and down from one split to the next. The third way avoids the question: it never fixes a split.' },
    { q: 'What if the result had to be as small as possible?', a: 'Turn all comparisons round: the stack drops larger digits, joining takes the smaller rest. One thing changes: if one rest is the beginning of the other, the shorter one is not always the better one. Put a sign larger than 9 at the end of both, and the comparison is right again.' },
    { q: 'Does it work with three belts?', a: 'Yes. Splitting means trying all pairs of numbers then, which is 500 times as much work. Digit by digit you would keep pairs of places for the first two belts, and for each pair the fewest tiles used of the third.' },
  ],
  related: ['remove-k-digits-for-the-smallest-number', 'each-letter-once-and-smallest', 'take-away-the-next-value-that-is-not-larger', 'rounds-until-nobody-is-smaller-than-the-one-before'],
}

// The second approach with one slip
function variant({ front = 'a.slice(i) >= b.slice(j)', fewest = 'Math.max(0, k - second.length)', most = 'Math.min(k, first.length)', more = 'text > best', join, end = 'best', loop }) {
  return `
function largestNumber(first, second, k) {
  const pick = (row, size) => {
    const stack = [];
    let spare = row.length - size;
    for (const digit of row) {
      while (spare > 0 && stack.length && stack.at(-1) < digit) { stack.pop(); spare--; }
      stack.push(digit);
    }
    return stack.slice(0, size).join("");
  };
  const join = ${join ?? `(a, b) => {
    let text = "", i = 0, j = 0;
    while (i < a.length || j < b.length) text += ${front} ? a[i++] : b[j++];
    return text;
  }`};
  let best = "";
  ${loop ?? `for (let size = ${fewest}; size <= ${most}; size++) {
    const text = join(pick(first, size), pick(second, k - size));
    if (${more}) best = text;
  }`}
  return ${end};
}
`
}
