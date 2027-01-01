const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const NAME = { a: 'apple', b: 'bee', c: 'cloud' }
const strips = (n) => `${n} ${n === 1 ? 'strip' : 'strips'}`
const listed = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const places = (a, b) => (a === b ? `place ${a}` : `places ${a} ${b === a + 1 ? 'and' : 'to'} ${b}`)

export default {
  rank: 699,
  title: 'Count stretches that hold all three letters',
  also: ['number of substrings containing all three characters', 'substrings with a, b and c', 'count substrings with all letters'],
  level: 'medium',
  tags: ['sliding window', 'counting'],
  topics: ['hash-tables', 'arrays'],
  about: 'A text has only the letters a, b and c. Count the pieces without gaps that contain each of the three at least once.',

  task: [
    'A roll of stickers shows three pictures: apples, bees and clouds. `roll` names them from left to right, `a`, `b` and `c`. You tear a strip off somewhere, that is one or more neighbouring stickers. A strip is complete when it has at least one apple, one bee and one cloud.',
    'Return how many different strips are complete. Two strips are different when they begin or end at another place, even if they show the same pictures. An empty roll has 0.',
  ],
  call: {
    name: 'countStrips',
    takes: { roll: { type: 'string', label: 'Roll', letters: 'abc', lettersSay: 'only the letters a, b and c', least: 0, upTo: 100000, most: 9 } },
    gives: 'long',
  },
  examples: [
    { in: { roll: 'abbcaab' }, out: 11, why: 'There is only one cloud, at place 3. One complete strip ends there, three end at place 4, three at place 5 and four at place 6.' },
    { in: { roll: 'ccba' }, out: 2, why: 'The strip has to reach the apple at the end. It can begin with the first cloud or with the second.' },
    { in: { roll: 'acbbacb' }, out: 13, why: 'The strip “acb” comes twice, at place 0 and at place 4. These are two different strips, and both count.' },
    { in: { roll: 'bbaab' }, out: 0, why: 'Not a single cloud is on the roll, so no strip is complete.' },
  ],
  limits: [
    { is: '0 to 100,000 stickers', so: 'There can be 5 billion strips, and nearly all of them may be complete. The answer needs 64 bits.' },
    { is: 'Only the letters a, b and c', so: 'Three numbers are enough to remember something about each picture.', met: ({ roll }) => /a/.test(roll) && /b/.test(roll) && /c/.test(roll) },
  ],
  hints: [
    'Take a strip that is complete. What happens if you make it longer, on the left or on the right?',
    'Fix the last sticker of the strip. The strip has to reach back until all three pictures are in it. Which picture decides how far that is?',
    'So for each last sticker you need the place where each picture was seen last. One of the three places is the smallest. How many strips does it stand for?',
  ],
  asks: {
    views: { roll: { type: 'row', label: 'the roll' } },
    *steps({ roll }) {
      const draw = (say, tone = {}, span) => ({ say, roll: { cells: roll, tone, span: span ? { strip: span } : {} } })
      yield draw('Seven stickers on a roll: a is an apple, b is a bee, c is a cloud.')
      yield draw('The places 2 to 4 show b, c and a. Each picture is there, so this strip is complete.', { good: [2, 3, 4] }, [2, 4])
      yield draw('One bee more in front does no harm. The places 1 to 4 are another complete strip.', { good: [1, 2, 3, 4] }, [1, 4])
      yield draw('The places 0 to 2 show only apples and bees. The cloud is missing, so this strip does not count.', { bad: [0, 1, 2] }, [0, 2])
      yield draw('The places 0, 2 and 3 show all three, but there is a gap between them. That is no strip.', { bad: [0, 2, 3] })
      yield draw('The places 3 to 6 are complete too: one c, two a and one b.', { good: [3, 4, 5, 6] }, [3, 6])
      yield draw('Wanted is only how many complete strips there are. Here it is 11.')
    },
  },
  cases: [
    { name: 'Empty roll', in: { roll: '' } },
    { name: 'One sticker', in: { roll: 'c' } },
    { name: 'One of each', in: { roll: 'cab' } },
    { name: 'One picture only', in: { roll: 'bbbbbb' } },
    { name: 'All three at the beginning', in: { roll: 'bcaaaaa' } },
    { name: 'All three at the end', in: { roll: 'aaaaacb' } },
    { name: 'The same strip twice', in: { roll: 'bcabbca' } },
    { name: 'In turn', in: { roll: 'cbacbacba' } },
    { name: 'The same picture at both ends', in: { roll: 'abbbca' } },
    { name: 'The rare one in the middle', in: { roll: 'ababcbaba' } },
  ],
  large: [1000, 20000, 100000],
  random: (r, n = r.int(0, 9)) => ({ roll: r.word(n, r.pick(['abc', 'abc', 'aabc', 'abbbc', 'abcccc'])) }),
  worst(n) { const third = Math.floor(n / 3); return { roll: 'b'.repeat(third) + 'c'.repeat(third) + 'a'.repeat(n - 2 * third) } },

  approaches: [
    {
      id: 'every-strip',
      name: 'Look at every strip',
      time: 'O(n²)', space: 'O(1)',
      cost: 'A roll of n stickers has n · (n + 1) / 2 strips. Each one costs a single step, because it is the strip before it with one sticker more.',
      idea: [
        'Choose the first sticker and make the strip longer, one sticker at a time. Remember which of the three pictures you have already met.',
        'As soon as all three are there, count one strip, and one more for every further sticker. A complete strip stays complete when it grows.',
      ],
      right: 'Each strip has one first and one last sticker, and this pair comes up exactly once. The three marks say which pictures lie between the two, so a strip is counted exactly when it is complete.',
      use: 'For rolls of a few thousand stickers, and to test the faster ways.',
      views: { roll: { type: 'row', label: 'the roll' }, met: { type: 'set', label: 'pictures met so far' } },
      *steps({ roll }) {
        const n = roll.length
        let total = 0
        yield { at: 'begin', say: 'No strip is counted yet. Every sticker gets its turn as the first one of a strip.', vars: { total }, roll: { cells: roll }, met: { cells: [] } }
        for (let start = 0; start < n; start++) {
          const met = new Set()
          let full = -1
          for (let end = start; end < n; end++) { met.add(roll[end]); if (met.size === 3 && full < 0) full = end }
          const more = full < 0 ? 0 : n - full, missing = [...'abc'].filter((x) => !met.has(x)).map((x) => NAME[x])
          total += more
          const tone = { gone: range(0, start), pair: range(start, full < 0 ? n : full), good: full < 0 ? [] : range(full, n) }
          yield { at: ['start', full < 0 ? 'look' : 'count'], say: full < 0 ? `From place ${start} on, no ${missing.join(' and no ')} comes any more. None of these strips is complete.` : `From place ${start} on, all three are there at place ${full}. The strip may end at ${places(full, n - 1)}: ${more} more, ${total} in all.`, vars: { start, total }, roll: { cells: roll, at: { start }, span: { strip: [start, n - 1] }, tone }, met: { cells: met, tone: { [full < 0 ? 'bad' : 'good']: [...met] } } }
        }
        yield { at: 'end', say: `Every first sticker has had its turn. ${strips(total)} ${total === 1 ? 'is' : 'are'} complete.`, vars: { total }, roll: { cells: roll }, met: { cells: [] } }
        return total
      },
      code: {
        python: `
def count_strips(roll):
    total = 0                                    #@ begin
    for start in range(len(roll)):               #@ start
        apple = bee = cloud = False
        for end in range(start, len(roll)):      #@ look
            if roll[end] == "a":
                apple = True
            elif roll[end] == "b":
                bee = True
            else:
                cloud = True
            if apple and bee and cloud:
                total += 1                       #@ count
    return total                                 #@ end
`,
        js: `
function countStrips(roll) {
  let total = 0;                                           //@ begin
  for (let start = 0; start < roll.length; start++) {      //@ start
    let apple = false, bee = false, cloud = false;
    for (let end = start; end < roll.length; end++) {      //@ look
      if (roll[end] === 'a') apple = true;
      else if (roll[end] === 'b') bee = true;
      else cloud = true;
      if (apple && bee && cloud) total++;                  //@ count
    }
  }
  return total;                                            //@ end
}
`,
        java: `
class Solution {
  static long countStrips(String roll) {
    long total = 0;                                        //@ begin
    for (int start = 0; start < roll.length(); start++) {  //@ start
      boolean apple = false, bee = false, cloud = false;
      for (int end = start; end < roll.length(); end++) {  //@ look
        if (roll.charAt(end) == 'a') apple = true;
        else if (roll.charAt(end) == 'b') bee = true;
        else cloud = true;
        if (apple && bee && cloud) total++;                //@ count
      }
    }
    return total;                                          //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

long long countStrips(const string& roll) {
  int n = roll.size();
  long long total = 0;                                     //@ begin
  for (int start = 0; start < n; start++) {                //@ start
    bool apple = false, bee = false, cloud = false;
    for (int end = start; end < n; end++) {                //@ look
      if (roll[end] == 'a') apple = true;
      else if (roll[end] == 'b') bee = true;
      else cloud = true;
      if (apple && bee && cloud) total++;                  //@ count
    }
  }
  return total;                                            //@ end
}
`,
      },
    },
    {
      id: 'shortest-from-each-start',
      name: 'Find the shortest strip from each start',
      time: 'O(n)', space: 'O(1)',
      cost: 'Both ends of the window only move to the right. Each sticker comes in once and goes out at most once, so there are at most 2n moves.',
      idea: [
        'For one start it is enough to know the first place at which the strip is complete. From there on every longer strip is complete as well, and you can count them all in one go: `n − end`.',
        'The next start does not have to search from the beginning. With one sticker less in front, the strip is complete at the same place or later, never earlier. So keep a window with a count for each picture. While it is complete, count for its start and let that sticker go.',
      ],
      right: 'When the window from `start` is complete at `end`, it was not complete one sticker earlier, otherwise `start` would have left already. So `end` is the first good end for this start, and the good ends are exactly `end` and all places after it. Every start leaves the window only after its strips have been counted.',
      use: 'When a longer piece is never worse than a shorter one. The same window counts pieces with a sum of at least s, if all numbers are positive.',
      views: { roll: { type: 'row', label: 'the roll' }, count: { type: 'map', label: 'pictures in the window' } },
      *steps({ roll }) {
        const n = roll.length, count = { a: 0, b: 0, c: 0 }
        let start = 0, total = 0
        const pairs = () => Object.entries(count), lack = () => Object.keys(count).filter((x) => !count[x])
        yield { at: 'begin', say: 'The window is empty. It takes in stickers on the right until it is complete.', vars: { total }, roll: { cells: roll }, count: { pairs: pairs() } }
        for (let end = 0; end < n; end++) {
          const x = roll[end]
          count[x]++
          const missing = lack()
          yield { at: 'take', say: `The ${NAME[x]} at place ${end} comes in. ${missing.length ? `The window still lacks ${missing.map((m) => (m === 'a' ? 'an apple' : `a ${NAME[m]}`)).join(' and ')}.` : 'Now all three pictures are inside.'}`, vars: { start, end, total }, roll: { cells: roll, at: { start: Math.min(start, end), end }, span: { window: [start, end] }, tone: { gone: range(0, start), pair: range(start, end), now: [end] } }, count: { pairs: pairs(), tone: { now: [x], bad: missing.filter((m) => m !== x) } } }
          while (!lack().length) {
            const out = roll[start], more = n - end
            total += more
            count[out]--
            const gone = !count[out]
            yield { at: ['count', 'drop'], say: `From place ${start} the strip may end at ${places(end, n - 1)}: ${more} more, ${total} in all. ${gone ? `Then the last ${NAME[out]} goes out.` : `Then one ${NAME[out]} goes, another one stays.`}`, vars: { start, end, total }, roll: { cells: roll, at: { start, end }, span: { window: [start, end] }, tone: { gone: range(0, start), bad: [start], pair: range(start + 1, end), good: range(end, n) } }, count: { pairs: pairs(), tone: { [gone ? 'bad' : 'now']: [out] } } }
            start++
          }
        }
        yield { at: 'end', say: `The roll is at its end. ${start < n ? `From place ${start} on no strip gets complete any more. ` : ''}In all ${strips(total)}.`, vars: { total }, roll: { cells: roll, tone: { gone: range(0, start) } }, count: { pairs: pairs() } }
        return total
      },
      code: {
        python: `
def count_strips(roll):
    count = {"a": 0, "b": 0, "c": 0}             #@ begin
    start = total = 0                            #@ begin
    for end, picture in enumerate(roll):
        count[picture] += 1                      #@ take
        while min(count.values()) > 0:
            total += len(roll) - end             #@ count
            count[roll[start]] -= 1              #@ drop
            start += 1                           #@ drop
    return total                                 #@ end
`,
        js: `
function countStrips(roll) {
  const count = { a: 0, b: 0, c: 0 };                      //@ begin
  let start = 0, total = 0;                                //@ begin
  for (let end = 0; end < roll.length; end++) {
    count[roll[end]]++;                                    //@ take
    while (count.a && count.b && count.c) {
      total += roll.length - end;                          //@ count
      count[roll[start]]--;                                //@ drop
      start++;                                             //@ drop
    }
  }
  return total;                                            //@ end
}
`,
        java: `
class Solution {
  static long countStrips(String roll) {
    int[] count = new int[3];                              //@ begin
    int start = 0;                                         //@ begin
    long total = 0;                                        //@ begin
    for (int end = 0; end < roll.length(); end++) {
      count[roll.charAt(end) - 'a']++;                     //@ take
      while (count[0] > 0 && count[1] > 0 && count[2] > 0) {
        total += roll.length() - end;                      //@ count
        count[roll.charAt(start) - 'a']--;                 //@ drop
        start++;                                           //@ drop
      }
    }
    return total;                                          //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

long long countStrips(const string& roll) {
  int count[3] = {0, 0, 0};                                //@ begin
  int start = 0, n = roll.size();                          //@ begin
  long long total = 0;                                     //@ begin
  for (int end = 0; end < n; end++) {
    count[roll[end] - 'a']++;                              //@ take
    while (count[0] && count[1] && count[2]) {
      total += n - end;                                    //@ count
      count[roll[start] - 'a']--;                          //@ drop
      start++;                                             //@ drop
    }
  }
  return total;                                            //@ end
}
`,
      },
    },
    {
      id: 'last-place-of-each',
      name: 'Remember where each picture was last',
      time: 'O(n)', space: 'O(1)',
      cost: 'For each sticker one number is written down and the smallest of three is taken. Nothing is looked at twice.',
      idea: [
        'Now hold the last sticker fixed and look back. For each of the three pictures, note the place where it was seen last. A complete strip has to reach back to all three of these places.',
        'Two of them do not matter. Whoever gets to the one that lies furthest back has passed the others on the way. So the strip may begin at this place or at any place before it.',
        'If the furthest one is at place 3, the starts 0, 1, 2 and 3 are good, which makes 4. A picture that has not come yet gets the place −1, and −1 + 1 adds 0 by itself.',
      ],
      right: 'A strip that begins after the smallest of the three places has lost that picture, because it was not seen again up to the end. A strip that begins there or earlier holds all three places. So exactly `smallest + 1` complete strips end at each sticker, and every strip ends at one sticker only.',
      use: 'The shortest way when you only want the number. It needs no window and works for stickers that arrive one by one.',
      views: { roll: { type: 'row', label: 'the roll' }, ends: { type: 'row', label: 'complete strips that end here', index: false }, last: { type: 'map', label: 'last place of each picture' } },
      *steps({ roll }) {
        const last = { a: -1, b: -1, c: -1 }, ends = []
        let total = 0
        yield { at: 'begin', say: 'No picture has been seen yet. The place −1 stands for that.', vars: { total }, roll: { cells: roll }, ends: { cells: ends }, last: { pairs: Object.entries(last) } }
        for (let place = 0; place < roll.length; place++) {
          const x = roll[place], old = last[x], before = Math.min(...Object.values(last)), back = (l) => Object.keys(l).reduce((m, k) => (l[k] < l[m] ? k : m))
          last[x] = place
          const far = back(last), smallest = last[far], missing = Object.keys(last).filter((k) => last[k] < 0)
          total += smallest + 1
          ends.push(smallest + 1)
          const seen = Object.fromEntries(Object.entries(last).filter(([, p]) => p >= 0))
          const first = `The first ${NAME[x]} comes at place ${place}.`, again = `${x === 'a' ? 'An' : 'A'} ${NAME[x]} again: its last place moves from ${old} to ${place}.`
          const why = missing.length ? `There was no ${listed(missing.map((k) => NAME[k])).replace(' and ', ' and no ')} yet, so nothing is complete.` : `The ${NAME[far]} at place ${smallest} ${smallest === before ? 'stays' : 'is'} furthest back, so a strip can begin at ${places(0, smallest)}: ${smallest + 1} more.`
          yield { at: ['note', 'add'], say: `${old < 0 ? first : again} ${why}`, vars: { place, total }, roll: { cells: roll, at: seen, span: missing.length ? {} : { starts: [0, smallest, 'good'] }, tone: { pair: range(smallest + 1, place), now: [place], good: range(0, smallest + 1) } }, ends: { cells: ends, tone: { [smallest < 0 ? 'now' : 'good']: [place] } }, last: { pairs: Object.entries(last), tone: missing.length ? { now: [x], bad: missing } : { now: [x], good: [far] } } }
        }
        yield { at: 'end', say: `${ends.length > 1 ? `Added up over all last stickers that makes ${strips(total)}.` : `The roll has too few stickers. That makes ${strips(total)}.`}`, vars: { total }, roll: { cells: roll }, ends: { cells: ends, tone: { good: range(0, ends.length).filter((i) => ends[i]) } }, last: { pairs: Object.entries(last) } }
        return total
      },
      code: {
        python: `
def count_strips(roll):
    last = {"a": -1, "b": -1, "c": -1}           #@ begin
    total = 0                                    #@ begin
    for place, picture in enumerate(roll):
        last[picture] = place                    #@ note
        total += min(last.values()) + 1          #@ add
    return total                                 #@ end
`,
        js: `
function countStrips(roll) {
  const last = { a: -1, b: -1, c: -1 };                    //@ begin
  let total = 0;                                           //@ begin
  for (let place = 0; place < roll.length; place++) {
    last[roll[place]] = place;                             //@ note
    total += Math.min(last.a, last.b, last.c) + 1;         //@ add
  }
  return total;                                            //@ end
}
`,
        java: `
class Solution {
  static long countStrips(String roll) {
    int[] last = {-1, -1, -1};                             //@ begin
    long total = 0;                                        //@ begin
    for (int place = 0; place < roll.length(); place++) {
      last[roll.charAt(place) - 'a'] = place;              //@ note
      total += Math.min(last[0], Math.min(last[1], last[2])) + 1;   //@ add
    }
    return total;                                          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
using namespace std;

long long countStrips(const string& roll) {
  int last[3] = {-1, -1, -1};                              //@ begin
  long long total = 0;                                     //@ begin
  for (int place = 0; place < (int)roll.size(); place++) {
    last[roll[place] - 'a'] = place;                       //@ note
    total += min({last[0], last[1], last[2]}) + 1;         //@ add
  }
  return total;                                            //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Adds only one strip for each last sticker',
      js: `
function countStrips(roll) {
  const last = { a: -1, b: -1, c: -1 };
  let total = 0;
  for (let place = 0; place < roll.length; place++) {
    last[roll[place]] = place;
    if (Math.min(last.a, last.b, last.c) >= 0) total++;
  }
  return total;
}
`,
    },
    {
      name: 'Begins again with an empty strip after each hit',
      js: `
function countStrips(roll) {
  let total = 0, met = new Set();
  for (let end = 0; end < roll.length; end++) {
    met.add(roll[end]);
    if (met.size === 3) { total += roll.length - end; met = new Set(); }
  }
  return total;
}
`,
    },
    {
      name: 'Counts strips that show the same pictures once',
      js: `
function countStrips(roll) {
  const strips = new Set();
  for (let start = 0; start < roll.length; start++) {
    for (let end = start + 3; end <= roll.length; end++) {
      const strip = roll.slice(start, end);
      if (strip.includes('a') && strip.includes('b') && strip.includes('c')) strips.add(strip);
      if (strips.size > 5000) return strips.size;
    }
  }
  return strips.size;
}
`,
    },
    {
      name: 'Forgets the strip that begins right at the furthest picture',
      js: `
function countStrips(roll) {
  const last = { a: -1, b: -1, c: -1 };
  let total = 0;
  for (let place = 0; place < roll.length; place++) {
    last[roll[place]] = place;
    total += Math.max(0, Math.min(last.a, last.b, last.c));
  }
  return total;
}
`,
    },
  ],
  mistakes: [
    { title: 'Adding one for each last sticker', text: 'That counts only one strip per end. But every sticker in front that you add keeps the strip complete, so all earlier starts count as well.', wrong: 'Adds only one strip for each last sticker', shows: { roll: 'aabc' } },
    { title: 'Starting from nothing after a hit', text: 'Strips may overlap. After the first complete strip its stickers are still needed: in “abca” the last three are complete too, and two of them were in the first strip.', wrong: 'Begins again with an empty strip after each hit', shows: { roll: 'abca' } },
    { title: 'Collecting the strips as texts', text: 'Different places make different strips, even with the same pictures. A set of texts throws the second one away, and it fills the memory on a long roll.', wrong: 'Counts strips that show the same pictures once', shows: { roll: 'bacbac' } },
    { title: 'Forgetting that places begin at 0', text: 'If the furthest picture lies at place 3, there are four starts and not three, because place 0 is one of them.', wrong: 'Forgets the strip that begins right at the furthest picture', shows: { roll: 'abc' } },
    { title: 'Adding up in 32 bits', text: 'A roll of 100,000 stickers in turn has almost 5 billion complete strips. More than about 2.1 billion do not fit into an `int`. The places do, only the total needs `long`, in C++ `long long`.' },
  ],
  questions: [
    { q: 'Why does the order of the other two pictures not matter?', a: 'Because a strip has no gaps. When it reaches back to the picture that lies furthest away, it runs over everything in between, and there the other two were seen last.' },
    { q: 'How do I count the strips that lack at least one picture?', a: 'Take all n · (n + 1) / 2 strips and subtract the complete ones. The other way round works too: count what lacks something, then subtract.' },
    { q: 'What if there are 26 letters instead of three?', a: 'Then keep 26 last places. Looking for the smallest of them costs 26 steps for each letter of the text. If that is too much, use the window with a number for how many letters are still missing.' },
    { q: 'What if a strip needs two apples?', a: 'Then the last place of the apple is not enough, you need the last but one. Keep the last two places of the apples and take the older one into the comparison.' },
    { q: 'How do I find the shortest complete strip?', a: 'For each last sticker the shortest one begins at the furthest picture, so its length is `place − smallest + 1`. Skip the stickers at which `smallest` is still −1, and keep the smallest of the other lengths instead of a sum.' },
  ],
  related: ['smallest-window-with-all-letters', 'count-stretches-with-exactly-k-kinds', 'count-stretches-with-small-product'],
}
