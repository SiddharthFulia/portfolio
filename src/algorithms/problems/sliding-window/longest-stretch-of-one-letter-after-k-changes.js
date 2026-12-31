const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const flagsOf = (n) => `${n} ${n === 1 ? 'flag' : 'flags'}`
const spares = (n) => (n === 0 ? 'no spare flag' : n === 1 ? 'one spare flag' : `${n} spare flags`)
const tally = (cells) => { const count = {}; for (const c of cells) count[c] = (count[c] ?? 0) + 1; return count }

export default {
  rank: 203,
  title: 'Longest stretch of one letter after k changes',
  also: ['longest repeating character replacement', 'longest run of equal letters with k replacements'],
  level: 'medium',
  tags: ['sliding window', 'counting'],
  topics: ['hash-tables', 'arrays'],
  about: 'You may replace up to k letters of a text. Find the longest piece that can then consist of a single letter.',

  task: [
    'Flags hang on a long line, one beside the other. `flags` names their colours from left to right, one capital letter for each colour. You have `k` spare flags, and each of them can be dyed in any colour. A spare flag takes the place of one that hangs there.',
    'Return how many neighbouring flags can have the same colour in the end. You choose the colour, and you need not use all spare flags.',
  ],
  call: {
    name: 'longestRow',
    takes: {
      flags: { type: 'string', label: 'Flags', letters: 'A-Z', lettersSay: 'only capital letters from A to Z', least: 1, upTo: 100000, most: 10 },
      k: { type: 'int', label: 'Spare flags k', min: 0, max: 100000, most: 10 },
    },
    gives: 'int',
  },
  examples: [
    { in: { flags: 'RYRBBGBRR', k: 1 }, out: 4, why: 'A new B in place of the G turns “BBGB” into four flags of one colour. R is the most frequent colour on the line, but with one spare flag it only comes to three.' },
    { in: { flags: 'YYYY', k: 2 }, out: 4, why: 'All flags have one colour already. The spare ones stay in the box, they cannot make the line longer.' },
    { in: { flags: 'GOOGOO', k: 1 }, out: 5, why: 'An O at place 3 joins two pairs. Using the spare flag right at the start, at place 0 or 1, would waste it.' },
    { in: { flags: 'WWVWWW', k: 0 }, out: 3, why: 'Without a spare flag, the longest row that hangs there already is the answer.' },
  ],
  limits: [
    { is: '1 to 100,000 flags', so: 'There are about 5 billion pieces. Even one look at each of them takes too long.' },
    { is: 'k from 0 to 100,000', so: 'k can be 0, and it can be larger than the number of flags. Then the whole line is the answer.' },
    { is: 'Capital letters, up to 26 different ones', so: 'Counting the colours of a piece takes only 26 numbers, however long the piece is.', met: ({ flags }) => new Set(flags).size === 26 },
  ],
  hints: [
    'Take one fixed piece of the line. How many spare flags does it need, and which colour would you choose for it?',
    'A piece needs its length less the count of its most frequent colour. So counts are enough, the order inside does not matter.',
    'Let a window grow on the right and keep the counts. A window that is no longer than the best one so far is of no interest.',
  ],
  asks: {
    views: { flags: { type: 'row', label: 'flags' } },
    *steps({ flags }) {
      const draw = (say, tone = {}, row, cells = flags) => ({ say, flags: { cells, tone, span: row ? { row } : {} } })
      yield draw('Nine flags on a line, each letter is a colour. We look for the longest row of one colour, and one flag may be replaced.')
      yield draw('As it hangs, no colour comes to more than two in a row.', { pair: [3, 4, 7, 8] })
      yield draw('Red comes to three when an R takes the place of the Y. The next flag is a B, and no spare one is left.', { pair: [0, 2], now: [1], bad: [3] }, [0, 2], 'RRRBBGBRR')
      yield draw('Five flags such as these do not count: two of them would have to be replaced, the G and an R.', { bad: [5, 7], pair: [3, 4, 6] }, [3, 7])
      yield draw('A B in place of the G joins four flags of one colour, without a gap.', { good: [3, 4, 5, 6] }, [3, 6], 'RYRBBBBRR')
      yield draw('Nothing longer can be reached. Asked for is the number of flags: 4.', { good: [3, 4, 5, 6] }, [3, 6], 'RYRBBBBRR')
    },
  },
  cases: [
    { name: 'One flag, nothing to replace it', in: { flags: 'R', k: 0 } },
    { name: 'All colours different', in: { flags: 'ABCDEF', k: 2 } },
    { name: 'One foreign flag between two rows', in: { flags: 'RRRBRRR', k: 1 } },
    { name: 'The best row is at the end', in: { flags: 'ABCCDCC', k: 1 } },
    { name: 'Far more spare flags than flags', in: { flags: 'RGB', k: 100000 } },
    { name: 'The most frequent colour is spread out', in: { flags: 'RBRGRYRBBB', k: 1 } },
    { name: 'A new colour every two flags', in: { flags: 'AABBCCAADD', k: 1 } },
    { name: 'A long row early, short ones after it', in: { flags: 'TTTTSUSTSU', k: 1 } },
    { name: 'Two colours in turn', in: { flags: 'BRBRBRBR', k: 2 } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(1, 10)) => ({ flags: r.word(n, r.pick(['RB', 'RGB', 'RGB', 'RGBYO'])), k: n > 10 ? n >> 5 : r.int(0, 3) }),
  worst: (n) => ({ flags: Array.from({ length: n }, (_, i) => String.fromCharCode(65 + (i % 26))).join(''), k: n >> 1 }),

  approaches: [
    {
      id: 'every-start',
      name: 'Try every first flag',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each of the n starts can run to the end of the line when k is large. The counts need 26 places at most.',
      idea: [
        'Fix the first flag of the piece and take in one flag after the other on the right. Count how often each colour is there.',
        'The best colour for a piece is the one it has most of, since all the others have to be replaced. So the piece needs its length less the largest count. As soon as that is more than k, the start is done.',
      ],
      right: 'Each further flag either belongs to the most frequent colour or has to be replaced as well. So the number of replacements never falls while a piece grows, and nothing behind the first bad end can be good again. Every start therefore gives its longest piece.',
      use: 'For lines of a few thousand flags, or as a check for the window.',
      views: { flags: { type: 'row', label: 'flags' }, count: { type: 'map', label: 'colours in this piece' } },
      *steps({ flags, k }) {
        const n = flags.length
        let best = 0
        for (let start = 0; start < n; start++) {
          const count = {}
          let most = 0, end = start
          while (end < n) {
            const more = Math.max(most, (count[flags[end]] ?? 0) + 1)
            if (end - start + 1 - more > k) break
            most = more
            count[flags[end]] = (count[flags[end]] ?? 0) + 1
            end++
          }
          const long = end - start, better = long > best, colour = Object.keys(count).find((c) => count[c] === most)
          best = Math.max(best, long)
          const need = long - most
          yield { at: ['count', 'best'], say: `“${flags.slice(start, end)}” ${need ? `needs ${need} new ${colour}` : 'needs no change'}. ${end < n ? `With the ${flags[end]} it would need ${need + 1}, too many.` : 'The line ends here.'} ${better ? `${flagsOf(long)}, the best so far.` : `The best stays ${best}.`}`, vars: { start, most, best }, flags: { cells: flags, at: { start }, span: { piece: [start, end - 1] }, tone: { gone: range(0, start), [better ? 'good' : 'pair']: range(start, end).filter((i) => flags[i] === colour), now: range(start, end).filter((i) => flags[i] !== colour), bad: end < n ? [end] : [] } }, count: { pairs: Object.entries(count), tone: { [better ? 'good' : 'pair']: [colour] } } }
        }
        yield { at: 'end', say: `Every first flag has been tried. The longest row has ${flagsOf(best)}.`, vars: { best }, flags: { cells: flags }, count: { pairs: [] } }
        return best
      },
      code: {
        python: `
def longest_row(flags, k):
    best = 0
    for start in range(len(flags)):
        count = {}
        most = 0
        for end in range(start, len(flags)):
            count[flags[end]] = count.get(flags[end], 0) + 1   #@ count
            most = max(most, count[flags[end]])                #@ count
            if end - start + 1 - most > k:                     #@ count
                break
            best = max(best, end - start + 1)                  #@ best
    return best                                                #@ end
`,
        js: `
function longestRow(flags, k) {
  let best = 0;
  for (let start = 0; start < flags.length; start++) {
    const count = Array(26).fill(0);
    let most = 0;
    for (let end = start; end < flags.length; end++) {
      const same = ++count[flags.charCodeAt(end) - 65];        //@ count
      if (same > most) most = same;                            //@ count
      if (end - start + 1 - most > k) break;                   //@ count
      if (end - start + 1 > best) best = end - start + 1;      //@ best
    }
  }
  return best;                                                 //@ end
}
`,
        java: `
class Solution {
  static int longestRow(String flags, int k) {
    int best = 0;
    for (int start = 0; start < flags.length(); start++) {
      int[] count = new int[26];
      int most = 0;
      for (int end = start; end < flags.length(); end++) {
        int same = ++count[flags.charAt(end) - 'A'];           //@ count
        most = Math.max(most, same);                           //@ count
        if (end - start + 1 - most > k) break;                 //@ count
        best = Math.max(best, end - start + 1);                //@ best
      }
    }
    return best;                                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
using namespace std;

int longestRow(const string& flags, int k) {
  int best = 0, n = flags.size();
  for (int start = 0; start < n; start++) {
    int count[26] = {};
    int most = 0;
    for (int end = start; end < n; end++) {
      int same = ++count[flags[end] - 'A'];                    //@ count
      most = max(most, same);                                  //@ count
      if (end - start + 1 - most > k) break;                   //@ count
      best = max(best, end - start + 1);                       //@ best
    }
  }
  return best;                                                 //@ end
}
`,
      },
    },
    {
      id: 'one-colour-at-a-time',
      name: 'One window for each colour',
      time: 'O(n)', space: 'O(1)',
      cost: 'For each colour the window walks over the line once, so at most 26 times. That number is fixed, but it still means up to 26 times the work of a single walk.',
      idea: [
        'Decide on the colour first. For red, all other flags are alike: they are foreign, and k of them may be replaced. So look for the longest piece with at most k foreign flags.',
        'A window does that. It takes in a flag on the right. If there are more than k foreign ones in it, it lets flags go on the left until one of the foreign ones has left.',
        'Do this for each colour that occurs. The longest window of all is the answer.',
      ],
      right: 'The best row has some colour, and in the round for this colour its foreign flags are exactly those that get replaced. In this round the window is always the longest allowed one that ends at `right`, because a piece with too many foreign flags cannot be mended by growing.',
      use: 'When there are few colours, or when you also have to say for each colour how far it can come.',
      views: { flags: { type: 'row', label: 'flags' }, longest: { type: 'map', label: 'longest row for each colour' } },
      *steps({ flags, k }) {
        const n = flags.length, longest = {}
        let best = 0
        for (const colour of new Set(flags)) {
          const alien = range(0, n).filter((i) => flags[i] !== colour), first = colour === flags[0]
          yield { at: 'colour', say: `This round is for ${colour}. ${alien.length ? `${alien.length === n - 1 ? 'All the other flags are' : 'Every other letter is'} foreign, and a window may hold at most ${k} of them.` : 'There is no other colour on the line.'}`, vars: { best }, flags: { cells: flags, tone: { pair: range(0, n).filter((i) => flags[i] === colour) } }, longest: { pairs: Object.entries(longest) } }
          let left = 0, foreign = 0, top = 0, from = 0
          for (let right = 0; right < n; right++) {
            const own = flags[right] === colour, start = left
            if (!own) foreign++
            const over = foreign > k
            while (foreign > k) { if (flags[left] !== colour) foreign--; left++ }
            const long = right - left + 1
            if (long > top) { top = long; from = left }
            if (!first) continue
            longest[colour] = top
            const what = own ? `Place ${right} is ${colour} and costs nothing.` : over ? `Place ${right} is foreign, one too many. Drop ${left - start === 1 ? `place ${start}` : `the places ${start} ${left - start === 2 ? 'and' : 'to'} ${left - 1}`} on the left.` : `Place ${right} is foreign, but a spare flag is free.`
            yield { at: over ? 'drop' : own ? ['take', 'best'] : ['take', 'foreign', 'best'], say: `${what} The window has ${long}, the longest ${long === top ? 'is' : 'stays'} ${top}.`, vars: { best: Math.max(best, top), left, right, foreign }, flags: { cells: flags, at: { left: Math.min(left, n - 1), right }, span: { window: [left, right] }, tone: { gone: range(0, start), pair: range(left, right + 1).filter((i) => flags[i] === colour), now: range(left, right + 1).filter((i) => flags[i] !== colour), bad: range(start, left) } }, longest: { pairs: Object.entries(longest), tone: { now: [colour] } } }
          }
          longest[colour] = top
          const better = top > best
          best = Math.max(best, top)
          if (!first) yield { at: ['take', 'foreign', 'drop', 'best'], say: `The same walk for ${colour}: the longest window is “${flags.slice(from, from + top)}” with ${top}. ${better ? 'That is the best so far.' : `The best stays ${best}.`}`, vars: { best }, flags: { cells: flags, span: { window: [from, from + top - 1] }, tone: { [better ? 'good' : 'pair']: range(from, from + top).filter((i) => flags[i] === colour), now: range(from, from + top).filter((i) => flags[i] !== colour) } }, longest: { pairs: Object.entries(longest), tone: { [better ? 'good' : 'now']: [colour] } } }
        }
        yield { at: 'end', say: `Every colour had its round. The longest row has ${flagsOf(best)}.`, vars: { best }, flags: { cells: flags }, longest: { pairs: Object.entries(longest), tone: { good: Object.keys(longest).filter((c) => longest[c] === best) } } }
        return best
      },
      code: {
        python: `
def longest_row(flags, k):
    best = 0
    for colour in set(flags):                      #@ colour
        left = foreign = 0                         #@ colour
        for right, flag in enumerate(flags):
            if flag != colour:                     #@ take
                foreign += 1                       #@ foreign
            while foreign > k:                     #@ drop
                if flags[left] != colour:          #@ drop
                    foreign -= 1                   #@ drop
                left += 1                          #@ drop
            best = max(best, right - left + 1)     #@ best
    return best                                    #@ end
`,
        js: `
function longestRow(flags, k) {
  let best = 0;
  for (const colour of new Set(flags)) {           //@ colour
    let left = 0, foreign = 0;                     //@ colour
    for (let right = 0; right < flags.length; right++) {
      if (flags[right] !== colour) foreign++;      //@ take foreign
      while (foreign > k) {                        //@ drop
        if (flags[left] !== colour) foreign--;     //@ drop
        left++;                                    //@ drop
      }
      best = Math.max(best, right - left + 1);     //@ best
    }
  }
  return best;                                     //@ end
}
`,
        java: `
class Solution {
  static int longestRow(String flags, int k) {
    int best = 0;
    for (char colour = 'A'; colour <= 'Z'; colour++) {   //@ colour
      if (flags.indexOf(colour) < 0) continue;     //@ colour
      int left = 0, foreign = 0;                   //@ colour
      for (int right = 0; right < flags.length(); right++) {
        if (flags.charAt(right) != colour) foreign++;    //@ take foreign
        while (foreign > k) {                      //@ drop
          if (flags.charAt(left) != colour) foreign--;   //@ drop
          left++;                                  //@ drop
        }
        best = Math.max(best, right - left + 1);   //@ best
      }
    }
    return best;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <set>
#include <string>
using namespace std;

int longestRow(const string& flags, int k) {
  int best = 0, n = flags.size();
  for (char colour : set<char>(flags.begin(), flags.end())) {   //@ colour
    int left = 0, foreign = 0;                     //@ colour
    for (int right = 0; right < n; right++) {
      if (flags[right] != colour) foreign++;       //@ take foreign
      while (foreign > k) {                        //@ drop
        if (flags[left] != colour) foreign--;      //@ drop
        left++;                                    //@ drop
      }
      best = max(best, right - left + 1);          //@ best
    }
  }
  return best;                                     //@ end
}
`,
      },
    },
    {
      id: 'window-that-never-shrinks',
      name: 'One window that never shrinks',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk over the line. Each flag brings one new count, one comparison and at most one step of the left end.',
      idea: [
        'One window is enough for all colours if it counts them. It is allowed as long as its length less the largest count is at most k.',
        'We only care about rows longer than the best one. So the window need not become smaller: when a flag comes in and the window is not allowed, one flag leaves on the left, and it keeps its length.',
        '`most` is the largest count that any window has had. It is never lowered, although it may no longer be true for the window of the moment. As soon as k flags in it have to be replaced, the window can only grow when `most` grows, and from then on only that brings a better answer.',
      ],
      right: 'Not too long: when `most` rises, some colour really has this count in the window. Until flags leave, the window only grows around these flags, up to at most `most + k`. So a row of that length exists. Not too short: take the best row, beginning at place a. As long as `left` stands at a, the window lies inside this row and needs at most k new flags, so it does not have to move. `left` never passes a before the whole row is in, and the length is never given up.',
      use: 'The shortest and quickest way. When you need the row itself, remember `left` each time `most` rises, or take the window that really shrinks.',
      views: { flags: { type: 'row', label: 'flags' }, count: { type: 'map', label: 'colours in the window' } },
      *steps({ flags, k }) {
        const n = flags.length, count = new Map()
        let left = 0, most = 0
        const draw = (at, say, right, tone) => ({ at, say, vars: { left, right, most, k }, flags: { cells: flags, at: { left, right }, span: { window: [left, right] }, tone: { gone: range(0, left), ...tone } }, count: { pairs: count, tone: { now: [flags[right]] } } })
        yield { at: 'begin', say: `\`most\` counts the commonest colour in the window, now 0. All other flags in it have to be replaced, so they may be ${k ? `${k} at most` : 'none'}.`, vars: { left, most, k }, flags: { cells: flags }, count: { pairs: [] } }
        for (let right = 0; right < n; right++) {
          const flag = flags[right], before = most
          count.set(flag, (count.get(flag) ?? 0) + 1)
          most = Math.max(most, count.get(flag))
          const long = right - left + 1, real = Math.max(...count.values())
          const size = most > before ? `${flag} is there ${most} ${most === 1 ? 'time' : 'times'}, a new record for \`most\`.` : `${flag} makes ${count.get(flag)}, \`most\` stays ${most}${real < most ? ', a count of the past' : ''}.`
          if (long - most <= k) {
            yield draw('count', `${size} Of ${flagsOf(long)} that leaves ${long - most} to replace${long > most ? `, and ${k} ${k === 1 ? 'is' : 'are'} allowed` : ''}. The window keeps ${long}.`, right, { good: range(left, right + 1) })
            continue
          }
          yield draw('count', `${size} Of ${flagsOf(long)} that leaves ${long - most} to replace, but only ${k} ${k === 1 ? 'is' : 'are'} allowed. The window cannot grow.`, right, { bad: [right], pair: range(left, right) })
          const out = flags[left]
          count.set(out, count.get(out) - 1)
          left++
          yield { at: 'slide', say: `So the ${out} at place ${left - 1} leaves. A window shorter than ${long - 1} could not beat what was found, so it only moves on.`, vars: { left, right, most, k }, flags: { cells: flags, at: { left, right }, span: { window: [left, right] }, tone: { gone: range(0, left - 1), bad: [left - 1], pair: range(left, right + 1) } }, count: { pairs: count, tone: { bad: [out] } } }
        }
        yield { at: 'end', say: `The window stands at the end and reaches from place ${left} to ${n - 1}. Its length is the answer: ${n} − ${left} = ${n - left}.`, vars: { left, most, k }, flags: { cells: flags, span: { window: [left, n - 1] } }, count: { pairs: count } }
        return n - left
      },
      code: {
        python: `
def longest_row(flags, k):
    count = {}                                     #@ begin
    left = most = 0                                #@ begin
    for right, flag in enumerate(flags):
        count[flag] = count.get(flag, 0) + 1       #@ count
        most = max(most, count[flag])              #@ count
        if right - left + 1 - most > k:            #@ count slide
            count[flags[left]] -= 1                #@ slide
            left += 1                              #@ slide
    return len(flags) - left                       #@ end
`,
        js: `
function longestRow(flags, k) {
  const count = {};                                //@ begin
  let left = 0, most = 0;                          //@ begin
  for (let right = 0; right < flags.length; right++) {
    const flag = flags[right];
    count[flag] = (count[flag] ?? 0) + 1;          //@ count
    most = Math.max(most, count[flag]);            //@ count
    if (right - left + 1 - most > k) {             //@ count slide
      count[flags[left]]--;                        //@ slide
      left++;                                      //@ slide
    }
  }
  return flags.length - left;                      //@ end
}
`,
        java: `
class Solution {
  static int longestRow(String flags, int k) {
    int[] count = new int[26];                     //@ begin
    int left = 0, most = 0;                        //@ begin
    for (int right = 0; right < flags.length(); right++) {
      int same = ++count[flags.charAt(right) - 'A'];   //@ count
      most = Math.max(most, same);                 //@ count
      if (right - left + 1 - most > k) {           //@ count slide
        count[flags.charAt(left) - 'A']--;         //@ slide
        left++;                                    //@ slide
      }
    }
    return flags.length() - left;                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
using namespace std;

int longestRow(const string& flags, int k) {
  int count[26] = {};                              //@ begin
  int left = 0, most = 0, n = flags.size();        //@ begin
  for (int right = 0; right < n; right++) {
    int same = ++count[flags[right] - 'A'];        //@ count
    most = max(most, same);                        //@ count
    if (right - left + 1 - most > k) {             //@ count slide
      count[flags[left] - 'A']--;                  //@ slide
      left++;                                      //@ slide
    }
  }
  return n - left;                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Adds k to the longest row that hangs there already',
      js: `
function longestRow(flags, k) {
  let run = 0, longest = 0;
  for (let i = 0; i < flags.length; i++) {
    run = i && flags[i] === flags[i - 1] ? run + 1 : 1;
    longest = Math.max(longest, run);
  }
  return Math.min(flags.length, longest + k);
}
`,
    },
    {
      name: 'Tries only the colour that is most frequent on the whole line',
      js: `
function longestRow(flags, k) {
  const count = {};
  for (const flag of flags) count[flag] = (count[flag] ?? 0) + 1;
  const colour = Object.keys(count).reduce((a, b) => (count[b] > count[a] ? b : a));
  let left = 0, foreign = 0, best = 0;
  for (let right = 0; right < flags.length; right++) {
    if (flags[right] !== colour) foreign++;
    while (foreign > k) if (flags[left++] !== colour) foreign--;
    best = Math.max(best, right - left + 1);
  }
  return best;
}
`,
    },
    {
      name: 'Does not lower the count of a flag that leaves',
      js: `
function longestRow(flags, k) {
  const count = {};
  let left = 0, most = 0;
  for (let right = 0; right < flags.length; right++) {
    count[flags[right]] = (count[flags[right]] ?? 0) + 1;
    most = Math.max(most, count[flags[right]]);
    if (right - left + 1 - most > k) left++;
  }
  return flags.length - left;
}
`,
    },
    {
      name: 'Begins again at the flag for which no spare one is left',
      js: `
function longestRow(flags, k) {
  let colour = flags[0], used = 0, run = 0, best = 0;
  for (const flag of flags) {
    if (flag !== colour && used === k) { colour = flag; used = 0; run = 0; }
    if (flag !== colour) used++;
    run++;
    best = Math.max(best, run);
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Lengthening the longest row by k', text: 'A spare flag can do more than add one place: it can join two rows. In “BBGB” one new flag makes four out of two. And at the end of the line there may be nothing to add to.', wrong: 'Adds k to the longest row that hangs there already', shows: { flags: 'BBGB', k: 1 } },
    { title: 'Settling on the most frequent colour', text: 'Which colour is best depends on the piece, not on the whole line. A colour that occurs often may be spread out so thinly that it never comes to a long row.', wrong: 'Tries only the colour that is most frequent on the whole line', shows: { flags: 'RYRBBGBRR', k: 1 } },
    { title: 'Forgetting the flag that leaves', text: '`most` may stay too high, the counts may not. If a flag leaves and its count stays, the same colour is counted twice later on, and `most` rises to a number that no window ever had.', wrong: 'Does not lower the count of a flag that leaves', shows: { flags: 'RYRBBGBRR', k: 1 } },
    { title: 'Starting afresh when the spare flags are gone', text: 'The last few flags of the old row can often be part of the next one. Give up flags on the left, one at a time, and not all of them at once.', wrong: 'Begins again at the flag for which no spare one is left', shows: { flags: 'GOOGOO', k: 1 } },
  ],
  questions: [
    { q: 'Why may the largest count be out of date?', a: 'Because it is only used to decide whether the window may become longer. For that, some colour needs a higher count than ever before. As long as no colour has it, the old value keeps the window at its old length, and that length was reached honestly.' },
    { q: 'Can I lower the largest count when a flag leaves?', a: 'You can, but then you have to look through all 26 counts to find the new one, and the window has to shrink in a loop. The result is the same. It is worth it when the window has to be a valid piece at every moment.' },
    { q: 'How do I find out which flags to replace?', a: 'Remember the place of the best window at the moment when it grows. Its most frequent colour is the one to keep, and every other flag in it gets replaced.' },
    { q: 'What changes if there are thousands of different values?', a: 'Take a map for the counts instead of 26 places. The single window still needs one walk. The way with one window for each colour becomes slow then, because every value gets a walk of its own.' },
    { q: 'Is this the same as flipping zeros into ones?', a: 'That is the case with two letters where only one of them may win. Here the winner is open, so the window has to know the count of every letter.' },
  ],
  related: ['longest-run-of-ones-with-k-flips', 'longest-stretch-without-repeats', 'smallest-window-with-all-letters'],
}
