const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const threads = (n) => (n === 1 ? '1 thread' : `${n} threads`)
// border[i] is the length of the longest part with which the first i threads begin and also end, shorter than all i
const bordersOf = (s) => { const border = Array(s.length + 1).fill(0); let k = 0; for (let i = 2; i <= s.length; i++) { while (k && s[i - 1] !== s[k]) k = border[k]; if (s[i - 1] === s[k]) k++; border[i] = k } return border }

export default {
  rank: 5013,
  title: 'Longest repeat that covers each beginning',
  also: ['longest period of every prefix', 'sum of maximal periods of all prefixes', 'shortest border of each prefix'],
  level: 'hard',
  parts: { strings: 'borders-and-periods' },
  tags: ['string matching', 'memoization'],
  topics: ['kmp'],
  about: 'A loom weaves one pattern again and again. For each beginning of a ribbon find the longest shorter pattern that gives it, and add up the lengths.',

  task: [
    'A loom weaves a pattern of coloured threads again and again. Then the ribbon is cut, and the cut may go through the middle of a pattern. Each letter of `ribbon` is the colour of one thread.',
    'Now look at every beginning of the ribbon: the first thread, the first two, and so on up to all of them. Which patterns could the loom have woven there? Take the longest one that has fewer threads than the beginning itself. If there is none, take 0. Return the sum of these lengths.',
  ],
  call: {
    name: 'sumOfPatterns',
    takes: { ribbon: { type: 'string', label: 'Ribbon', least: 1, upTo: 200000, most: 10, letters: 'a-z', lettersSay: 'only small letters from a to z' } },
    gives: 'long',
  },
  examples: [
    { in: { ribbon: 'rgrbrgr' }, out: 16, why: 'The longest shorter patterns have 0, 0, 2, 0, 4, 4 and 6 threads. All seven threads could come from “rgrb”, but also from “rgrbrg”, and that one is longer.' },
    { in: { ribbon: 'rgb' }, out: 0, why: 'Each thread has a new colour. No beginning comes from a shorter pattern.' },
    { in: { ribbon: 'ggggg' }, out: 10, why: 'Five green threads come from a pattern of four, four from a pattern of three, and so on: 0 + 1 + 2 + 3 + 4.' },
  ],
  limits: [
    { is: '1 to 200,000 threads', so: 'With equal threads the sum is about 20 billion, which is more than 32 bits can hold. Trying each length for each beginning takes as many tries.' },
  ],
  hints: [
    'Say a pattern of 6 threads gives a beginning of 7. Lay a copy of the ribbon below it, moved by 6 threads. Which threads lie below each other, and what must be true of them?',
    'A part with which a beginning starts and also ends is called a border. A pattern of p threads belongs to a border of i − p threads. Do you want the longest border or the shortest one?',
    'Each border of a text, apart from the longest, is also a border of the longest one. So whose answer can you copy?',
  ],
  asks: {
    views: { ribbon: { type: 'row', label: 'ribbon', index: false }, pattern: { type: 'row', label: 'pattern, woven again and again', index: false }, longest: { type: 'row', label: 'longest shorter pattern up to here', index: false } },
    *steps({ ribbon }) {
      const out = [0, 0, 2, 0, 4, 4, 6], n = ribbon.length
      const draw = (say, upTo, p, known, tone = {}) => ({ say, ribbon: { cells: ribbon, tone: { ...tone, gone: range(upTo, n) } }, pattern: { cells: p ? ribbon.slice(0, p).repeat(n).slice(0, upTo) : '', tone: p ? { now: range(0, p), pair: range(p, upTo) } : {} }, longest: { cells: out.map((x, i) => (i < known ? x : '')), tone: known && known < n ? { now: [known - 1] } : known ? { good: range(0, n) } : {} } })
      yield draw('A ribbon from the loom, r for red, g for green, b for blue. Which pattern was it?', n, 0, 0)
      yield draw('One red thread, and then a red and a green one: no shorter pattern gives them. That is 0 twice.', 2, 0, 2)
      yield draw('Three threads come from “rg”, woven again and cut after the red one: 2.', 3, 2, 3)
      yield draw('The blue one is new. No pattern of one, two or three threads gives all four: 0.', 4, 0, 4, { bad: [3] })
      yield draw('Six threads come from “rgrb”: 4.', 6, 4, 6)
      yield draw('All seven could come from “rgrb” as well.', 7, 4, 6)
      yield draw('But “rgrbrg” gives them too, and it is longer. So it is 6 here.', 7, 6, 7)
      yield draw('Add up: 0 + 0 + 2 + 0 + 4 + 4 + 6 = 16.', n, 0, n)
    },
  },
  hidden: [
    { name: 'A single thread', in: { ribbon: 'w' }, breaks: 'Counting the beginning as its own pattern. It must be shorter, so the sum is 0.' },
    { name: 'Two equal threads', in: { ribbon: 'bb' }, breaks: 'Starting with the third thread. Two blue ones already come from a pattern of one.' },
    { name: 'A border inside a border', in: { ribbon: 'rrgrr' }, breaks: 'Taking the shortest pattern. Five threads come from “rrg”, but also from “rrgr”.', catches: ['Takes the shortest pattern'] },
    { name: 'Three borders, one inside the other', in: { ribbon: 'rgrgrgr' }, breaks: 'Going down by one border only. The borders of all seven threads have 5, 3 and 1 threads.', catches: ['Goes down by one border only'] },
    { name: 'The pattern is never complete twice', in: { ribbon: 'gbrwgb' }, breaks: 'Asking for a pattern that is woven at least twice in full. Here only its first two threads come again.', catches: ['Wants the pattern twice in full', 'Wants only whole patterns'] },
    { name: 'A thread breaks a long border', in: { ribbon: 'rrgrrrg' }, breaks: 'Starting from nothing when a thread does not go on with the border. The sixth thread breaks “rr”, but “rr” also ends there.', catches: ['Starts from nothing when a thread does not fit'] },
    { name: 'The last thread is new', in: { ribbon: 'gggggb' }, breaks: 'Looking only at the whole ribbon. That one has no shorter pattern, but its beginnings have.', catches: ['Looks only at the whole ribbon', 'Counts the whole beginning when nothing shorter fits'] },
    { name: 'Largest size, all threads equal', size: 200000, make: (r, n) => ({ ribbon: 'y'.repeat(n) }), want: ({ ribbon }) => (ribbon.length * (ribbon.length - 1)) / 2, breaks: 'Going down all borders for each beginning. Here each one has as many borders as threads, and the sum needs more than 32 bits.', catches: ['every-border', 'Counts in 32 bits'] },
    { name: 'Largest size, half and half', size: 200000, make: (r, n) => ({ ribbon: 'y'.repeat(n >> 1) + 'v'.repeat(n - (n >> 1)) }), want: ({ ribbon }) => { const h = ribbon.length >> 1; return (h * (h - 1)) / 2 }, breaks: 'Trying each length. In the second half no pattern fits, and each try compares many equal threads first.', catches: ['every-length', 'every-border'] },
    { name: 'Largest size, two colours by chance', size: 200000, make: (r, n) => ({ ribbon: r.word(n, 'gr') }), breaks: 'Counting in 32 bits, or trying each length. Most beginnings have a pattern almost as long as themselves, but many thousands have none at all.', catches: ['every-length', 'Counts in 32 bits'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Trying each length. With 26 colours most beginnings have no shorter pattern, and only the last try shows it.', catches: ['every-length'] },
    { name: 'Largest size, a pattern inside a pattern', size: 200000, make: (r, n) => { let a = 'r', b = 'rg'; while (b.length < n) [a, b] = [b, b + a]; return { ribbon: b.slice(0, n) } }, breaks: 'Going down one border, or taking the longest. In this ribbon the borders lie inside each other at every size.', catches: ['Goes down by one border only', 'Takes the shortest pattern'] },
  ],
  // Mostly a pattern woven several times, sometimes with one wrong thread
  random(r, n = r.int(1, 10)) {
    if (n > 10) return { ribbon: r.word(n, 'abcdefghijklmnopqrstuvwxyz') }
    const colours = r.pick(['rg', 'rg', 'rgb'])
    if (r.chance(0.3)) return { ribbon: r.word(n, colours) }
    const row = [...r.word(r.int(1, 5), colours).repeat(n).slice(0, n)]
    if (r.chance(0.4)) row[r.int(0, n - 1)] = r.pick([...colours])
    return { ribbon: row.join('') }
  },
  worst: (n) => ({ ribbon: 'y'.repeat(n >> 1) + 'v'.repeat(n - (n >> 1)) }),

  approaches: [
    {
      id: 'every-length',
      name: 'Try each length, the long ones first',
      time: 'O(n³)', space: 'O(1)',
      cost: 'There are n beginnings with up to n lengths each, and one try compares up to n threads. Often the first thread already differs, but not always.',
      idea: [
        'Take each beginning by itself. Try the pattern that is shorter by one thread, then the one shorter by two, and so on. The first one that fits is the longest.',
        'For a try, lay a copy of the ribbon below it, moved by the length of the pattern. If all threads that lie below each other are equal up to the end of the beginning, the loom could have woven it.',
      ],
      right: 'If each thread equals the one that lies p places in front of it, then the first p threads come again and again, and the other way round. All lengths below the beginning are tried from long to short, so the first hit is the longest one, and without a hit there is none.',
      use: 'For ribbons of a few hundred threads, and to check a faster way.',
      views: { ribbon: { type: 'row', label: 'ribbon', index: false }, pattern: { type: 'row', label: 'pattern, woven again and again', index: false }, longest: { type: 'row', label: 'longest shorter pattern up to here', index: false } },
      *steps({ ribbon }) {
        const n = ribbon.length, longest = [0, ...Array(n - 1).fill('')]
        let total = 0
        const draw = (i, p, tone = {}, low = {}, line = {}) => ({ ribbon: { cells: ribbon, tone: { ...tone, gone: range(i, n) } }, pattern: { cells: p ? ribbon.slice(0, p).repeat(n).slice(0, i) : '', tone: low }, longest: { cells: [...longest], tone: line } })
        yield { at: 'begin', say: 'The first thread alone has no shorter pattern, so it adds nothing. Start with two threads.', vars: { total }, ...draw(1, 0, {}, {}, { now: [0] }) }
        for (let i = 2; i <= n; i++) {
          longest[i - 1] = 0
          for (let p = i - 1; p > 0; p--) {
            let k = 0
            while (p + k < i && ribbon[p + k] === ribbon[k]) k++
            const word = ribbon.slice(0, p), at = [...(p === i - 1 ? ['next'] : []), 'length']
            if (p + k === i) {
              total += p; longest[i - 1] = p
              yield { at: [...at, 'found'], say: `“${word}” gives the first ${i} threads. It is the longest shorter pattern, so add ${p}.`, vars: { i, p, total }, ...draw(i, p, { good: range(0, i) }, { now: range(0, p), good: range(p, i) }, { good: [i - 1] }) }
              break
            }
            yield { at, say: `“${word}” for ${i} threads: thread ${p + k + 1} would be ${ribbon[k]}, but it is ${ribbon[p + k]}.${p === 1 ? ' No shorter pattern fits, so add 0.' : ''}`, vars: { i, p, total }, ...draw(i, p, { bad: [p + k] }, { now: range(0, p), bad: [p + k] }, { now: [i - 1] }) }
          }
        }
        yield { at: 'end', say: `All beginnings are done. The sum is ${total}.`, vars: { total }, ...draw(n, 0, {}, {}, { good: range(0, n) }) }
        return total
      },
      code: {
        python: `
def sum_of_patterns(ribbon):
    total = 0                                            #@ begin
    for i in range(2, len(ribbon) + 1):                  #@ next
        for p in range(i - 1, 0, -1):                    #@ length
            k = 0                                        #@ length
            while p + k < i and ribbon[p + k] == ribbon[k]:    #@ length
                k += 1                                   #@ length
            if p + k == i:                               #@ length
                total += p                               #@ found
                break                                    #@ found
    return total                                         #@ end
`,
        js: `
function sumOfPatterns(ribbon) {
  let total = 0;                                         //@ begin
  for (let i = 2; i <= ribbon.length; i++) {             //@ next
    for (let p = i - 1; p > 0; p--) {                    //@ length
      let k = 0;                                         //@ length
      while (p + k < i && ribbon[p + k] === ribbon[k]) k++;    //@ length
      if (p + k === i) {                                 //@ length
        total += p;                                      //@ found
        break;                                           //@ found
      }
    }
  }
  return total;                                          //@ end
}
`,
        java: `
class Solution {
  static long sumOfPatterns(String ribbon) {
    long total = 0;                                      //@ begin
    for (int i = 2; i <= ribbon.length(); i++) {         //@ next
      for (int p = i - 1; p > 0; p--) {                  //@ length
        int k = 0;                                       //@ length
        while (p + k < i && ribbon.charAt(p + k) == ribbon.charAt(k)) k++;     //@ length
        if (p + k == i) {                                //@ length
          total += p;                                    //@ found
          break;                                         //@ found
        }
      }
    }
    return total;                                        //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

long long sumOfPatterns(const string& ribbon) {
  long long total = 0;                                   //@ begin
  int n = ribbon.size();                                 //@ begin
  for (int i = 2; i <= n; i++) {                         //@ next
    for (int p = i - 1; p > 0; p--) {                    //@ length
      int k = 0;                                         //@ length
      while (p + k < i && ribbon[p + k] == ribbon[k]) k++;     //@ length
      if (p + k == i) {                                  //@ length
        total += p;                                      //@ found
        break;                                           //@ found
      }
    }
  }
  return total;                                          //@ end
}
`,
      },
    },
    {
      id: 'every-border',
      name: 'Go down the borders of each beginning',
      time: 'O(n²)', space: 'O(n)',
      cost: 'The table of the longest borders takes one walk. But a beginning can have as many borders as threads, and then going down costs that many steps for each of the n beginnings.',
      idea: [
        'A pattern of p threads gives a beginning of i threads when the last i − p threads equal the first i − p. Such a part, with which a text begins and also ends, is called a border. The longest shorter pattern belongs to the shortest border.',
        'First note the longest border of each beginning, in one walk. The next shorter border is the longest border of this border. So go down in the table until the next step would lead to 0.',
      ],
      right: 'A border that is shorter than the longest one stands at both ends of the longest one as well, so it is one of its borders too. Going down therefore misses none. The last one above 0 is the shortest, and the pattern is what is left of the beginning without it.',
      use: 'When you need all lengths of patterns that fit, and not only the longest one.',
      views: { ribbon: { type: 'row', label: 'ribbon', index: false }, border: { type: 'row', label: 'longest border up to here', index: false }, longest: { type: 'row', label: 'longest shorter pattern up to here', index: false } },
      *steps({ ribbon }) {
        const n = ribbon.length, border = bordersOf(ribbon), longest = [0, ...Array(n - 1).fill('')]
        let total = 0
        const draw = (i, s = 0, tone = {}, line = {}) => ({ ribbon: { cells: ribbon, tone: { kept: range(0, s), good: range(i - s, i), gone: range(i, n) } }, border: { cells: border.slice(1), tone }, longest: { cells: [...longest], tone: line } })
        yield { at: 'table', say: 'First note the longest border of each beginning: how many threads stand at its front and also at its end.', vars: {}, ...draw(n, 0, { now: range(0, n) }) }
        for (let i = 2; i <= n; i++) {
          const chain = []
          for (let b = border[i]; b > 0; b = border[b]) chain.push(b)
          const s = chain.at(-1) ?? 0, word = ribbon.slice(0, i)
          if (s) total += i - s
          longest[i - 1] = s ? i - s : 0
          const way = chain.length === 1 ? `“${word}” has one border, “${ribbon.slice(0, s)}”.` : `“${word}” has borders of ${listed(chain)} threads. The shortest is “${ribbon.slice(0, s)}”.`
          yield { at: ['next', ...(chain.length > 1 ? ['down'] : []), ...(s ? ['add'] : [])], say: s ? `${way} The pattern has ${i} − ${s} = ${i - s}.` : `“${word}” has no border. No shorter pattern gives it, so add 0.`, vars: { i, total }, ...draw(i, s, { now: [i - 1], pair: chain.map((b) => b - 1) }, { [s ? 'good' : 'now']: [i - 1] }) }
        }
        yield { at: 'end', say: `The sum of all lengths is ${total}.`, vars: { total }, ...draw(n, 0, {}, { good: range(0, n) }) }
        return total
      },
      code: {
        python: `
def longest_borders(ribbon):
    border = [0] * (len(ribbon) + 1)
    k = 0
    for i in range(2, len(ribbon) + 1):
        while k > 0 and ribbon[i - 1] != ribbon[k]:
            k = border[k]
        if ribbon[i - 1] == ribbon[k]:
            k += 1
        border[i] = k
    return border

def sum_of_patterns(ribbon):
    border = longest_borders(ribbon)                     #@ table
    total = 0                                            #@ table
    for i in range(2, len(ribbon) + 1):                  #@ next
        shortest = border[i]                             #@ next
        while border[shortest] > 0:                      #@ next
            shortest = border[shortest]                  #@ down
        if shortest > 0:                                 #@ next
            total += i - shortest                        #@ add
    return total                                         #@ end
`,
        js: `
function longestBorders(ribbon) {
  const border = new Array(ribbon.length + 1).fill(0);
  let k = 0;
  for (let i = 2; i <= ribbon.length; i++) {
    while (k > 0 && ribbon[i - 1] !== ribbon[k]) k = border[k];
    if (ribbon[i - 1] === ribbon[k]) k++;
    border[i] = k;
  }
  return border;
}

function sumOfPatterns(ribbon) {
  const border = longestBorders(ribbon);                 //@ table
  let total = 0;                                         //@ table
  for (let i = 2; i <= ribbon.length; i++) {             //@ next
    let shortest = border[i];                            //@ next
    while (border[shortest] > 0) {                       //@ next
      shortest = border[shortest];                       //@ down
    }
    if (shortest > 0) total += i - shortest;             //@ next add
  }
  return total;                                          //@ end
}
`,
        java: `
class Solution {
  static int[] longestBorders(String ribbon) {
    int[] border = new int[ribbon.length() + 1];
    int k = 0;
    for (int i = 2; i <= ribbon.length(); i++) {
      while (k > 0 && ribbon.charAt(i - 1) != ribbon.charAt(k)) k = border[k];
      if (ribbon.charAt(i - 1) == ribbon.charAt(k)) k++;
      border[i] = k;
    }
    return border;
  }

  static long sumOfPatterns(String ribbon) {
    int[] border = longestBorders(ribbon);               //@ table
    long total = 0;                                      //@ table
    for (int i = 2; i <= ribbon.length(); i++) {         //@ next
      int shortest = border[i];                          //@ next
      while (border[shortest] > 0) {                     //@ next
        shortest = border[shortest];                     //@ down
      }
      if (shortest > 0) total += i - shortest;           //@ next add
    }
    return total;                                        //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> longestBorders(const string& ribbon) {
  int n = ribbon.size(), k = 0;
  vector<int> border(n + 1, 0);
  for (int i = 2; i <= n; i++) {
    while (k > 0 && ribbon[i - 1] != ribbon[k]) k = border[k];
    if (ribbon[i - 1] == ribbon[k]) k++;
    border[i] = k;
  }
  return border;
}

long long sumOfPatterns(const string& ribbon) {
  vector<int> border = longestBorders(ribbon);           //@ table
  long long total = 0;                                   //@ table
  int n = ribbon.size();                                 //@ table
  for (int i = 2; i <= n; i++) {                         //@ next
    int shortest = border[i];                            //@ next
    while (border[shortest] > 0) {                       //@ next
      shortest = border[shortest];                       //@ down
    }
    if (shortest > 0) total += i - shortest;             //@ next add
  }
  return total;                                          //@ end
}
`,
      },
    },
    {
      id: 'copy-the-shortest-border',
      name: 'Copy the shortest border from the longest one',
      time: 'O(n)', space: 'O(n)',
      cost: 'The border grows by at most one with each thread, so going back costs at most n steps in all. The shortest border is then a single look.',
      idea: [
        'Keep a second row next to the longest borders: the shortest border of each beginning. Nobody has to go down then, because somebody has been there before.',
        'Find the longest border of the beginning. If it has a shortest border itself, that one is the shortest here too. If it has none, it is the shortest itself. Without any border there is nothing to add.',
      ],
      right: 'All borders of a beginning, apart from the longest, are borders of this longest one. So both have the same shortest border, unless the longest one has none at all. It has fewer threads than the beginning, and therefore its place in the row is already filled.',
      use: 'For long ribbons, and whenever a chain is followed again and again to the same end.',
      views: { ribbon: { type: 'row', label: 'ribbon', index: false }, border: { type: 'row', label: 'longest border up to here', index: false }, shortest: { type: 'row', label: 'shortest border up to here', index: false } },
      *steps({ ribbon }) {
        const n = ribbon.length, border = bordersOf(ribbon), shortest = Array(n + 1).fill(0)
        let total = 0, k = 0
        const draw = (i, b, known, ribbonTone = {}, line = {}, low = {}) => ({ ribbon: { cells: ribbon, tone: { ...ribbonTone, gone: range(i, n) } }, border: { cells: border.slice(1).map((x, j) => (j < b ? x : '')), tone: line }, shortest: { cells: shortest.slice(1).map((x, j) => (j < known ? x : '')), tone: low } })
        yield { at: 'begin', say: 'One thread has no border, as a border must be shorter than the whole. Both rows begin with 0.', vars: { k, total }, ...draw(1, 1, 1, {}, { now: [0] }, { now: [0] }) }
        for (let i = 2; i <= n; i++) {
          const c = ribbon[i - 1], back = []
          while (k && c !== ribbon[k]) { back.push(k); k = border[k] }
          const fits = c === ribbon[k], next = ribbon[back.length ? back[0] : k]
          if (fits) k++
          const word = ribbon.slice(0, k)
          const say = back.length
            ? `Thread ${i} is ${c}, but behind the border of ${back[0]} comes ${next}. Go back to ${listed([...back.slice(1), fits ? k - 1 : 0])}. ${fits ? `There it fits, and the longest border is “${word}”.` : 'It does not fit there either: no border, nothing to add.'}`
            : fits ? `Thread ${i} is ${c}, just like thread ${k}. So the longest border is “${word}”.` : `Thread ${i} is ${c}, and the ribbon begins with ${next}. No border, nothing to add.`
          yield { at: ['next', ...(back.length ? ['back'] : []), ...(fits ? ['grow'] : []), 'note'], say, vars: { i, k, total }, ...draw(i, i, k ? i - 1 : i, k ? { kept: range(0, Math.min(k, i - k)), pair: range(Math.min(k, i - k), k), good: range(Math.max(k, i - k), i) } : { bad: [i - 1] }, { now: [i - 1], pair: back.map((b) => b - 1) }) }
          if (!k) continue
          const s = shortest[k] || k
          shortest[i] = s; total += i - s
          yield { at: 'copy', say: `“${word}” ${shortest[k] ? `has the shortest border “${ribbon.slice(0, s)}”. Copy it: this is the shortest one here too.` : 'has no border of its own, so it is the shortest one.'} The pattern has ${i} − ${s} = ${i - s}.`, vars: { i, k, total }, ...draw(i, i, i, { kept: range(0, s), good: range(i - s, i) }, { now: [i - 1] }, { good: [i - 1], pair: [k - 1] }) }
        }
        yield { at: 'end', say: `The last thread is done. The patterns have ${threads(total)} together.`, vars: { total }, ...draw(n, n, n) }
        return total
      },
      code: {
        python: `
def sum_of_patterns(ribbon):
    n = len(ribbon)
    border = [0] * (n + 1)                               #@ begin
    shortest = [0] * (n + 1)                             #@ begin
    total = k = 0                                        #@ begin
    for i in range(2, n + 1):                            #@ next
        while k > 0 and ribbon[i - 1] != ribbon[k]:      #@ next
            k = border[k]                                #@ back
        if ribbon[i - 1] == ribbon[k]:                   #@ next
            k += 1                                       #@ grow
        border[i] = k                                    #@ note
        if k > 0:                                        #@ note
            shortest[i] = shortest[k] if shortest[k] > 0 else k    #@ copy
            total += i - shortest[i]                     #@ copy
    return total                                         #@ end
`,
        js: `
function sumOfPatterns(ribbon) {
  const n = ribbon.length;
  const border = new Array(n + 1).fill(0);               //@ begin
  const shortest = new Array(n + 1).fill(0);             //@ begin
  let total = 0, k = 0;                                  //@ begin
  for (let i = 2; i <= n; i++) {                         //@ next
    while (k > 0 && ribbon[i - 1] !== ribbon[k]) {       //@ next
      k = border[k];                                     //@ back
    }
    if (ribbon[i - 1] === ribbon[k]) k++;                //@ next grow
    border[i] = k;                                       //@ note
    if (k > 0) {                                         //@ note
      shortest[i] = shortest[k] > 0 ? shortest[k] : k;   //@ copy
      total += i - shortest[i];                          //@ copy
    }
  }
  return total;                                          //@ end
}
`,
        java: `
class Solution {
  static long sumOfPatterns(String ribbon) {
    int n = ribbon.length(), k = 0;                      //@ begin
    int[] border = new int[n + 1];                       //@ begin
    int[] shortest = new int[n + 1];                     //@ begin
    long total = 0;                                      //@ begin
    for (int i = 2; i <= n; i++) {                       //@ next
      while (k > 0 && ribbon.charAt(i - 1) != ribbon.charAt(k)) {    //@ next
        k = border[k];                                   //@ back
      }
      if (ribbon.charAt(i - 1) == ribbon.charAt(k)) k++; //@ next grow
      border[i] = k;                                     //@ note
      if (k > 0) {                                       //@ note
        shortest[i] = shortest[k] > 0 ? shortest[k] : k; //@ copy
        total += i - shortest[i];                        //@ copy
      }
    }
    return total;                                        //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

long long sumOfPatterns(const string& ribbon) {
  int n = ribbon.size(), k = 0;                          //@ begin
  vector<int> border(n + 1, 0), shortest(n + 1, 0);      //@ begin
  long long total = 0;                                   //@ begin
  for (int i = 2; i <= n; i++) {                         //@ next
    while (k > 0 && ribbon[i - 1] != ribbon[k]) {        //@ next
      k = border[k];                                     //@ back
    }
    if (ribbon[i - 1] == ribbon[k]) k++;                 //@ next grow
    border[i] = k;                                       //@ note
    if (k > 0) {                                         //@ note
      shortest[i] = shortest[k] > 0 ? shortest[k] : k;   //@ copy
      total += i - shortest[i];                          //@ copy
    }
  }
  return total;                                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the shortest pattern',
      js: `
function sumOfPatterns(ribbon) {
  const border = [0, 0];
  let total = 0, k = 0;
  for (let i = 2; i <= ribbon.length; i++) {
    while (k > 0 && ribbon[i - 1] !== ribbon[k]) k = border[k];
    if (ribbon[i - 1] === ribbon[k]) k++;
    border.push(k);
    if (k > 0) total += i - k;
  }
  return total;
}
`,
    },
    {
      name: 'Goes down by one border only',
      js: `
function sumOfPatterns(ribbon) {
  const border = [0, 0];
  let total = 0, k = 0;
  for (let i = 2; i <= ribbon.length; i++) {
    while (k > 0 && ribbon[i - 1] !== ribbon[k]) k = border[k];
    if (ribbon[i - 1] === ribbon[k]) k++;
    border.push(k);
    if (k > 0) total += i - (border[k] || k);
  }
  return total;
}
`,
    },
    {
      name: 'Counts the whole beginning when nothing shorter fits',
      js: `
function sumOfPatterns(ribbon) {
  const border = [0, 0], shortest = [0, 0];
  let total = 0, k = 0;
  for (let i = 2; i <= ribbon.length; i++) {
    while (k > 0 && ribbon[i - 1] !== ribbon[k]) k = border[k];
    if (ribbon[i - 1] === ribbon[k]) k++;
    border.push(k);
    shortest.push(k > 0 ? shortest[k] || k : 0);
    total += i - shortest[i];
  }
  return total;
}
`,
    },
    {
      name: 'Wants only whole patterns',
      js: `
function sumOfPatterns(ribbon) {
  const border = [0, 0];
  let total = 0, k = 0;
  for (let i = 2; i <= ribbon.length; i++) {
    while (k > 0 && ribbon[i - 1] !== ribbon[k]) k = border[k];
    if (ribbon[i - 1] === ribbon[k]) k++;
    border.push(k);
    const p = i - k;
    if (k > 0 && i % p === 0) {
      let times = 2;
      while ((i / p) % times > 0) times++;
      total += i / times;
    }
  }
  return total;
}
`,
    },
    {
      name: 'Wants the pattern twice in full',
      js: `
function sumOfPatterns(ribbon) {
  const border = [0, 0];
  let total = 0, k = 0;
  for (let i = 2; i <= ribbon.length; i++) {
    while (k > 0 && ribbon[i - 1] !== ribbon[k]) k = border[k];
    if (ribbon[i - 1] === ribbon[k]) k++;
    border.push(k);
    const p = i - k;
    if (2 * p <= i) total += p * Math.floor(i / 2 / p);
  }
  return total;
}
`,
    },
    {
      name: 'Starts from nothing when a thread does not fit',
      js: `
function sumOfPatterns(ribbon) {
  const shortest = [0, 0];
  let total = 0, k = 0;
  for (let i = 2; i <= ribbon.length; i++) {
    if (ribbon[i - 1] !== ribbon[k]) k = 0;
    if (ribbon[i - 1] === ribbon[k]) k++;
    shortest.push(k > 0 ? shortest[k] || k : 0);
    if (k > 0) total += i - shortest[i];
  }
  return total;
}
`,
    },
    {
      name: 'Looks only at the whole ribbon',
      js: `
function sumOfPatterns(ribbon) {
  const n = ribbon.length, border = [0, 0];
  let k = 0;
  for (let i = 2; i <= n; i++) {
    while (k > 0 && ribbon[i - 1] !== ribbon[k]) k = border[k];
    if (ribbon[i - 1] === ribbon[k]) k++;
    border.push(k);
  }
  while (border[k] > 0) k = border[k];
  return k > 0 ? n - k : 0;
}
`,
    },
    {
      name: 'Counts in 32 bits',
      js: `
function sumOfPatterns(ribbon) {
  const border = [0, 0], shortest = [0, 0];
  let total = 0, k = 0;
  for (let i = 2; i <= ribbon.length; i++) {
    while (k > 0 && ribbon[i - 1] !== ribbon[k]) k = border[k];
    if (ribbon[i - 1] === ribbon[k]) k++;
    border.push(k);
    shortest.push(k > 0 ? shortest[k] || k : 0);
    if (k > 0) total = (total + i - shortest[i]) | 0;
  }
  return total;
}
`,
    },
  ],
  mistakes: [
    { title: 'The longest border gives the shortest pattern', text: 'The usual table holds the longest border of each beginning. What is left without it is the smallest period, so the shortest pattern. Here the longest pattern is asked for, and that one needs the shortest border.', wrong: 'Takes the shortest pattern', shows: { ribbon: 'rrgrr' } },
    { title: 'One step down is not enough', text: 'The border of the border is the second longest one, not the shortest. With equal threads there are many more below it. Go on until there is none, or copy the end from the longest border.', wrong: 'Goes down by one border only', shows: { ribbon: 'gggg' } },
    { title: 'A cut pattern counts too', text: 'The ribbon may be cut anywhere. “rgrbrg” gives seven threads although its second copy has only one thread left. So the length of the pattern need not divide the length of the beginning.', wrong: 'Wants only whole patterns', shows: { ribbon: 'rgr' } },
    { title: 'Nothing found is 0', text: 'A beginning always comes from a pattern as long as itself, but that one is not shorter. If there is no border, add 0 and not the whole length.', wrong: 'Counts the whole beginning when nothing shorter fits', shows: { ribbon: 'rgb' } },
    { title: 'A sum that is too large', text: 'Each length fits into 32 bits, but the sum over 200,000 beginnings does not. In Java and C++ the sum needs a 64-bit number, in Python and JavaScript it fits as it is.' },
  ],
  questions: [
    { q: 'How often does the longest pattern fit into the beginning?', a: 'At most twice. The shortest border never overlaps itself: if it were longer than half of the beginning, its copies at the front and at the end would share some threads, and those would be a shorter border. So the pattern has at least half as many threads as the beginning.' },
    { q: 'Do I still need the row of the longest borders?', a: 'Yes. When a thread does not go on with the border, the next candidate is the second longest border, and only that row leads there. The shortest one would skip all those between them.' },
    { q: 'Is there a way without borders?', a: 'Yes. Measure for each place how long a copy of the ribbon that starts there agrees with the ribbon. Then walk from left to right and put each copy on a stack. Take copies from the top that have ended. The one on top started last, and its start is the longest pattern. That is O(n) as well.' },
    { q: 'What if the shortest pattern is asked for?', a: 'Then the longest border is enough, and the second row is not needed. The length of the beginning minus its longest border is the smallest period.' },
  ],
  related: ['longest-border-of-every-beginning', 'smallest-period-of-every-beginning', 'is-the-text-one-piece-repeated', 'smallest-text-for-a-table-of-borders', 'shortest-stamp-that-prints-a-text'],
}
